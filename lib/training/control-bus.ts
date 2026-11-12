/**
 * Control bus: the cable between the keypad on the bulkhead (React) and the
 * board in the electric box (simulator). The keypad writes `state`, the sim
 * writes `telemetry`, the control panel writes `link` (what is plugged into what).
 */
import type { ConnectionResult } from "./controls";

export type Mode = "auto" | "cool" | "heat" | "fan";
export type PumpRelayFault = "ok" | "noPower" | "trigger" | "open" | "stuckOn" | "fuse";
export type FaultWord = "HPF" | "LPF" | "LAC" | "ASF" | "FIL" | "PLF";
/** Raw safety trip from the refrigeration sim (chiller controls show these by name) */
export type TripCode = "HPF" | "LPF" | "FLOW" | "FRZ" | "OL";

export interface ControlState {
  power: boolean;
  mode: Mode;
  setpoint: number;
  fanAuto: boolean;
  /** 1..6 manual fan speed */
  fanSpeed: number;
  /** Chiller controls: the stage is enabled at the keypad (TWLC Chiller On/Off) */
  enabled: boolean;
  /** Chiller controls: 'call for service' lock-out, needs the dealer unlock */
  locked: boolean;
}

export interface Telemetry {
  cabin: number;
  running: boolean;
  calling: boolean;
  fault: FaultWord | null;
  trip: TripCode | null;
  /** Supply air °F, or loop supply °F on a chiller */
  supply: number;
  /** Seawater in / out °F */
  sw: number;
  waterOut: number;
  suctP: number;
  headP: number;
  amps: number;
  /** Loop / seawater flow is adequate */
  flowOk: boolean;
  /** Compressor run time, sim seconds */
  runSec: number;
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
  /** Name of the compressor switching part, in the tech's words (for the Set-up card) */
  switchLabel: string;
  pumpRelayId: string | null;
  pumpRelayFault: PumpRelayFault;
}

type Listener = () => void;

const TELEMETRY_KEYS: (keyof Telemetry)[] = ["cabin", "running", "calling", "fault", "trip", "supply", "sw", "waterOut", "suctP", "headP", "amps", "flowOk", "runSec"];

const quantize = (v: Telemetry[keyof Telemetry]): Telemetry[keyof Telemetry] => (typeof v === "number" ? Math.round(v * 10) / 10 : v);

export const EMPTY_TELEMETRY: Telemetry = { cabin: 78, running: false, calling: false, fault: null, trip: null, supply: 78, sw: 82, waterOut: 82, suctP: 0, headP: 0, amps: 0, flowOk: true, runSec: 0 };

class ControlBus {
  state: ControlState = { power: false, mode: "auto", setpoint: 72, fanAuto: true, fanSpeed: 4, enabled: true, locked: false };
  telemetry: Telemetry = { ...EMPTY_TELEMETRY };
  link: Link = { boardId: "dglc", keypadId: "elite", adapterId: null, status: "ok", live: true, phantomVolts: true, compressorSwitch: "onboard-relay", switchLabel: "Compressor relay K1", pumpRelayId: null, pumpRelayFault: "ok" };
  /** A mystery-fault quiz is running: the keypad gives power / mode / fan, the call is always on */
  quiz = false;
  /** Who runs the unit: the cabin keypad, or the bench switches (jumpered board) */
  source: "keypad" | "bench" = "keypad";
  /** Set by a keypad that cleared a fault (TWLC Enter); the sim consumes it */
  faultAck = false;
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
    if (TELEMETRY_KEYS.every((k) => quantize(o[k]) === quantize(t[k]))) return;
    this.telemetry = t;
    this.emit();
  }

  setLink(patch: Partial<Link>): void {
    this.link = { ...this.link, ...patch };
    this.emit();
  }

  /** The keypad asks the board to clear a safety fault (TWLC: Enter on the fault screen). */
  ackFault(): void {
    this.faultAck = true;
  }

  /** Does the keypad, as wired and as selected, currently run the unit? (also in a mystery-fault call) */
  get controls(): boolean {
    return this.link.live && this.source === "keypad";
  }

  /** Cooling / heating demand from set point vs cabin, the way a thermostat decides. */
  demand(cabin: number): { call: boolean; mode: "cool" | "heat" } {
    const s = this.state;
    if (!s.power || s.mode === "fan" || !s.enabled || s.locked) return { call: false, mode: s.mode === "heat" ? "heat" : "cool" };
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
