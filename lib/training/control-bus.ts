/**
 * Control bus: the cable between the keypad on the bulkhead (React) and the
 * board in the electric box (simulator). The keypad writes `state`, the sim
 * writes `telemetry`, the control panel writes `link` (what is plugged into what).
 */
import type { ConnectionResult } from "./controls";

export type Mode = "auto" | "cool" | "heat" | "fan";
export type PumpRelayFault = "ok" | "noPower" | "trigger" | "open" | "stuckOn" | "fuse";
export type FaultWord = "HPF" | "LPF" | "LAC" | "ASF" | "FIL" | "PLF";

export interface ControlState {
  power: boolean;
  mode: Mode;
  setpoint: number;
  fanAuto: boolean;
  /** 1..6 manual fan speed */
  fanSpeed: number;
}

export interface Telemetry {
  cabin: number;
  running: boolean;
  calling: boolean;
  fault: FaultWord | null;
}

export interface Link {
  boardId: string;
  keypadId: string;
  adapterId: string | null;
  status: ConnectionResult["status"];
  /** true when the keypad can actually run the unit */
  live: boolean;
  phantomVolts: boolean;
  compressorSwitch: "triac" | "relay-board" | "onboard-relay";
  pumpRelayId: string | null;
  pumpRelayFault: PumpRelayFault;
}

type Listener = () => void;

class ControlBus {
  state: ControlState = { power: false, mode: "auto", setpoint: 72, fanAuto: true, fanSpeed: 4 };
  telemetry: Telemetry = { cabin: 78, running: false, calling: false, fault: null };
  link: Link = { boardId: "dglc", keypadId: "elite", adapterId: null, status: "ok", live: true, phantomVolts: true, compressorSwitch: "onboard-relay", pumpRelayId: null, pumpRelayFault: "ok" };
  /** A mystery-fault quiz is running: bench toggles take over from the keypad */
  quiz = false;
  /** Who runs the unit: the cabin keypad, or the bench switches (jumpered board) */
  source: "keypad" | "bench" = "keypad";
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  setState(patch: Partial<ControlState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  setTelemetry(t: Telemetry): void {
    const o = this.telemetry;
    if (o.cabin === t.cabin && o.running === t.running && o.calling === t.calling && o.fault === t.fault) return;
    this.telemetry = t;
    this.emit();
  }

  setLink(patch: Partial<Link>): void {
    this.link = { ...this.link, ...patch };
    this.emit();
  }

  /** Does the keypad, as wired and as selected, currently run the unit? */
  get controls(): boolean {
    return this.link.live && this.source === "keypad" && !this.quiz;
  }

  /** Cooling / heating demand from set point vs cabin, the way a thermostat decides. */
  demand(cabin: number): { call: boolean; mode: "cool" | "heat" } {
    const s = this.state;
    if (!s.power || s.mode === "fan") return { call: false, mode: "cool" };
    const diff = 2;
    if (s.mode === "cool") return { call: cabin > s.setpoint, mode: "cool" };
    if (s.mode === "heat") return { call: cabin < s.setpoint, mode: "heat" };
    if (cabin >= s.setpoint + diff) return { call: true, mode: "cool" };
    if (cabin <= s.setpoint - diff) return { call: true, mode: "heat" };
    return { call: false, mode: cabin >= s.setpoint ? "cool" : "heat" };
  }

  /** Blower percent from the fan setting. */
  fanPercent(): number {
    const s = this.state;
    if (!s.power) return 0;
    if (s.fanAuto) return 100;
    return Math.round(35 + (s.fanSpeed - 1) * 13);
  }
}

export const bus = new ControlBus();
