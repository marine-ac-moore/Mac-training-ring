/** Electrical-side physics and the virtual meter for the training rig. */
import type { ElecSpec } from "./sim-spec";

export interface ElecParams {
  hold: boolean;
  vPct: number;
  call: boolean;
  breaker: boolean;
  revPol: boolean;
  loose: boolean;
  undersized: boolean;
  cap: "good" | "weak" | "open" | "shorted";
  startOpen: boolean;
  runOpen: boolean;
  grounded: boolean;
  relay: "ok" | "open" | "welded";
  pumpRelay: boolean;
  fanCap: "good" | "weak";
  /** Compressor lead off at the terminal / burnt off */
  compWireOff: boolean;
  /** Mechanically seized compressor: locked rotor with good parts */
  seized: boolean;
  /** Display cable / keypad: bad = board has power but no call ever reaches it */
  displayCable: "ok" | "bad";
  /** Shared pump relay condition (set from the control panel) */
  pumpRelayFault: "ok" | "noPower" | "trigger" | "open" | "stuckOn" | "fuse";
  /** Board output leaks a little voltage through a triac / snubber when open */
  phantomVolts: boolean;
}

export const ELEC_DEFAULTS: ElecParams = {
  hold: true, vPct: 100, call: true, breaker: true, revPol: false, loose: false, undersized: false,
  cap: "good", startOpen: false, runOpen: false, grounded: false, relay: "ok", pumpRelay: false, fanCap: "good",
  compWireOff: false, seized: false, displayCable: "ok", pumpRelayFault: "ok", phantomVolts: true,
};

export type CompMode = "off" | "run" | "lr" | "ol" | "dead" | "nowire";

export interface ElecState {
  brkTrip: boolean;
  elci: boolean;
  olOpen: boolean;
  heat: number;
  brkT: number;
  pumpNF: number;
  boardHPF: boolean;
  capDis: boolean;
  strikes: number;
  I: { comp: number; fan: number; pump: number };
  Vs: number;
  Vt: number;
  It: number;
  Rl: number;
  mode: CompMode;
  power: boolean;
  relay: boolean;
  lastCall: boolean;
}

export function initialElecState(keepStrikes?: number): ElecState {
  return {
    brkTrip: false, elci: false, olOpen: false, heat: 0, brkT: 0, pumpNF: 0, boardHPF: false, capDis: false,
    strikes: keepStrikes ?? 0, I: { comp: 0, fan: 0, pump: 0 }, Vs: 0, Vt: 0, It: 0, Rl: 0.15, mode: "off", power: false, relay: false, lastCall: true,
  };
}

/** Is reverse polarity a thing on this supply? Only single-phase 115 V boats. */
export const canReversePolarity = (S: ElecSpec): boolean => S.nom < 200 && S.phase === 1;

function solveCurrents(p: ElecParams, s: ElecState, S: ElecSpec): { Vt: number; Ic: number; If: number; Ip: number; mode: CompMode } {
  let Vt = s.Vs, Ic = 0, If = 0, Ip = 0, mode: CompMode = "off";
  for (let i = 0; i < 4; i++) {
    const on = s.relay && !s.olOpen && !(p.grounded && !p.hold);
    if (!on) {
      Ic = 0;
      mode = s.relay && s.olOpen ? "ol" : "off";
    } else if (p.compWireOff) {
      Ic = 0;
      mode = "nowire";
    } else if (p.runOpen) {
      Ic = 0;
      mode = "dead";
    } else if (p.seized || (!S.inverter && (p.startOpen || p.cap === "open" || p.cap === "shorted" || Vt < 0.8 * S.nom || mode === "lr"))) {
      Ic = S.LRA * (Vt / S.nom) * (p.cap === "shorted" ? 1.1 : 1);
      mode = "lr";
    } else {
      Ic = S.RLA * (p.cap === "weak" && !S.inverter ? 1.22 : 1) * (S.nom / Math.max(Vt, 1));
      mode = "run";
    }
    If = S.FLA * (p.fanCap === "weak" ? 0.8 : 1) * (Vt / S.nom);
    const relayBlocks = p.pumpRelayFault === "noPower" || p.pumpRelayFault === "trigger" || p.pumpRelayFault === "open" || p.pumpRelayFault === "fuse";
    const wantsPump = p.call && p.displayCable === "ok" && !p.pumpRelay && !s.boardHPF;
    Ip = p.pumpRelayFault === "stuckOn" ? S.PA * (Vt / S.nom) : wantsPump && !relayBlocks ? S.PA * (Vt / S.nom) : 0;
    Vt = s.Vs - (Ic + If + Ip) * s.Rl;
  }
  return { Vt, Ic, If, Ip, mode };
}

function heatAndTrips(p: ElecParams, s: ElecState, S: ElecSpec, dt: number): void {
  if (s.mode === "lr") s.heat += dt / 5;
  else if (s.mode === "run") {
    let h = 0;
    if (p.cap === "weak" && !S.inverter) h += 1 / 300;
    if (s.Vt < 0.9 * S.nom) h += (0.9 * S.nom - s.Vt) / (0.1 * S.nom) / 200;
    if (s.I.pump === 0 && S.PA > 0) h += 1 / 900;
    s.heat = h ? s.heat + dt * h : Math.max(0, s.heat - dt / 240);
  } else if (!s.olOpen) s.heat = Math.max(0, s.heat - dt / 240);
  if (!s.olOpen && s.heat >= 1 && !p.hold) s.olOpen = true;
  s.heat = Math.min(s.heat, 1.3);
  if (s.olOpen) {
    s.heat -= dt / 150;
    if (s.heat <= 0.3) s.olOpen = false;
  }
  if (s.It > S.BRK) {
    s.brkT += dt * ((s.It / S.BRK) ** 2 - 1);
    if (s.brkT > 40 && !p.hold) s.brkTrip = true;
  } else s.brkT = Math.max(0, s.brkT - dt * 0.05);
  if (s.mode === "run" && s.I.pump === 0 && p.call && S.PA > 0) {
    s.pumpNF += dt;
    if (s.pumpNF > 75 && !p.hold) s.boardHPF = true;
  } else if (s.I.pump > 0) s.pumpNF = Math.max(0, s.pumpNF - dt);
}

/** Advance the electrical state by dt simulated seconds (mutates s). */
export function elecStep(s: ElecState, p: ElecParams, S: ElecSpec, dt: number): void {
  if (!canReversePolarity(S)) p.revPol = false;
  if (!p.call && s.lastCall) {
    s.boardHPF = false;
    s.pumpNF = 0;
  }
  s.lastCall = p.call;
  if (!p.breaker) {
    s.boardHPF = false;
    s.pumpNF = 0;
  }
  s.Vs = (S.src * p.vPct) / 100;
  s.power = p.breaker && !s.brkTrip && !s.elci;
  const calling = p.call && p.displayCable === "ok";
  s.relay = s.power && ((calling && p.relay !== "open" && !s.boardHPF) || p.relay === "welded");
  if (s.relay && p.grounded && !s.olOpen && !p.hold) s.elci = true;
  s.Rl = 0.15 + (p.loose ? 0.9 : 0) + (p.undersized ? 0.5 : 0);
  if (s.power) {
    const r = solveCurrents(p, s, S);
    s.Vt = r.Vt;
    s.I = { comp: r.Ic, fan: r.If, pump: r.Ip };
    s.mode = r.mode;
  } else {
    s.Vt = 0;
    s.I = { comp: 0, fan: 0, pump: 0 };
    s.mode = "off";
  }
  s.It = s.I.comp + s.I.fan + s.I.pump;
  heatAndTrips(p, s, S, dt);
  if (s.power) s.capDis = false;
}

export type MeasUnit = "V" | "Ω" | "µF" | "A";

export interface Measurement {
  key: string;
  tp: string;
  label: string;
  unit: MeasUnit;
}

export const MEASUREMENTS: readonly Measurement[] = [
  { key: "in_V", tp: "1", label: "Shore inlet: line voltage", unit: "V" },
  { key: "in_NG", tp: "1", label: "Shore inlet: neutral to ground", unit: "V" },
  { key: "brk_V", tp: "2", label: "A/C breaker output: line to neutral", unit: "V" },
  { key: "tb_LG", tp: "3", label: "Unit terminal block: line to ground", unit: "V" },
  { key: "tb_NG", tp: "3", label: "Unit terminal block: neutral to ground", unit: "V" },
  { key: "cr_V", tp: "4", label: "Compressor C to R: voltage", unit: "V" },
  { key: "cr_O", tp: "4", label: "Compressor C to R: resistance", unit: "Ω" },
  { key: "cs_O", tp: "4", label: "Compressor C to S: resistance", unit: "Ω" },
  { key: "sr_O", tp: "4", label: "Compressor S to R: resistance", unit: "Ω" },
  { key: "cg_O", tp: "4", label: "Compressor C to ground: resistance", unit: "Ω" },
  { key: "cap_F", tp: "5", label: "Run capacitor: capacitance", unit: "µF" },
  { key: "comp_A", tp: "6", label: "Clamp on compressor common: amps", unit: "A" },
  { key: "pump_V", tp: "8", label: "Pump terminals: voltage", unit: "V" },
  { key: "pump_A", tp: "8", label: "Clamp on pump lead: amps", unit: "A" },
  { key: "fan_A", tp: "7", label: "Clamp on blower lead: amps", unit: "A" },
  { key: "pr_ac", tp: "9", label: "Pump relay: AC L1 to L2", unit: "V" },
  { key: "pr_trig", tp: "9", label: "Pump relay: trigger A to B (this unit)", unit: "V" },
  { key: "pr_pmp", tp: "9", label: "Pump relay: PMP L1 to L2 (output)", unit: "V" },
  { key: "pr_ohm", tp: "9", label: "Pump relay: AC L1 to PMP L1 resistance", unit: "Ω" },
];

export function measLabel(m: Measurement, S: ElecSpec): string {
  let l = m.label;
  if (S.nom >= 200) {
    if (m.key === "in_NG") l = "Shore inlet: L2 to ground";
    if (m.key === "brk_V") l = "A/C breaker output: L1 to L2";
    if (m.key === "tb_LG") l = "Unit terminal block: L1 to ground";
    if (m.key === "tb_NG") l = "Unit terminal block: L2 to ground";
  }
  if (S.inverter && m.key === "cap_F") l = "Run capacitor (none on an inverter drive)";
  return `TP${m.tp} · ${l}`;
}

export interface MeterReading {
  v?: string;
  sub?: string;
  danger?: string;
}

const f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);
const f2 = (v: number): string => (Math.round(v * 100) / 100).toFixed(2);

const LIVE_OHMS = "This circuit is live. Never take resistance or capacitance readings with power on: you can blow the meter fuse, damage the meter and get hurt. Turn the A/C breaker off and verify dead first.";
const REV_OHMS = "Breaker is OFF but this circuit is still live: reverse polarity means the single-pole breaker opened the neutral and the hot conductor still runs to the unit. Always verify dead to ground before touching anything.";
const CAP_CHARGE = "The run capacitor can hold a charge after the breaker is off. Discharge it with a resistor tool before testing.";

function liveReadings(key: string, p: ElecParams, s: ElecState, S: ElecSpec, live: boolean, revLive: boolean): MeterReading {
  const n = (): number => (Math.random() - 0.5) * 0.2;
  const hi = S.nom >= 200;
  switch (key) {
    case "in_V": return { v: f1(s.Vs - s.It * 0.04 + n()) };
    case "in_NG": return { v: hi ? f1(s.Vs / 2 + n()) : f1(p.revPol ? s.Vs : 0.3 + (p.loose && live ? s.It * 0.35 : 0) + Math.abs(n())) };
    case "brk_V": return { v: live ? f1(s.Vs - s.It * s.Rl * 0.4 + n()) : f1(Math.abs(n())) };
    case "tb_LG": return { v: live ? f1(hi ? s.Vt / 2 : p.revPol ? 0.3 : s.Vt) : revLive ? f1(s.Vs - 0.6) : f1(Math.abs(n())) };
    case "tb_NG": return { v: hi ? (live ? f1(s.Vt / 2) : "0.0") : live ? f1(p.revPol ? s.Vs : 0.2 + (p.loose ? s.It * 0.5 : 0)) : revLive ? f1(s.Vs - 0.3) : f1(Math.abs(n())) };
    case "cr_V": return s.relay && !p.compWireOff ? { v: f1(s.Vt + n()) } : p.phantomVolts && s.power && (p.compWireOff || !s.relay) ? { v: f1(s.Vs * (p.compWireOff && s.relay ? 0.92 : 0.31) + n()), sub: p.compWireOff && s.relay ? "no load on the lead" : "phantom: leakage, no load" } : { v: f1(Math.abs(n())) };
    case "comp_A": return { v: f2(s.I.comp) };
    case "pump_V": return { v: s.I.pump > 0 ? f1(s.Vt + n()) : f1(Math.abs(n())) };
    case "pump_A": return { v: f2(s.I.pump) };
    case "fan_A": return { v: f2(s.I.fan) };
    case "pr_ac": return { v: p.pumpRelayFault === "noPower" ? f1(Math.abs(n())) : f1(s.Vs + n()), sub: p.pumpRelayFault === "noPower" ? "POWER LED dark" : "POWER LED lit" };
    case "pr_trig": { const trig = p.call && p.displayCable === "ok" && !p.pumpRelay && !s.boardHPF && p.pumpRelayFault !== "trigger"; return { v: trig ? f1(s.Vt + n()) : f1(Math.abs(n())), sub: trig ? "unit is calling the pump" : p.pumpRelayFault === "trigger" ? "no trigger from this unit" : "no call" }; }
    case "pr_pmp": return { v: s.I.pump > 0 ? f1(s.Vt + n()) : f1(Math.abs(n())), sub: p.pumpRelayFault === "open" ? "PUMP LED lit, no output" : p.pumpRelayFault === "fuse" ? "fuse open" : s.I.pump > 0 ? "pump running" : "" };
    default: return { v: "---" };
  }
}

function deadReadings(key: string, p: ElecParams, s: ElecState, S: ElecSpec): MeterReading {
  switch (key) {
    case "cr_O": return { v: p.runOpen || s.olOpen ? "OL" : f2(S.cr) };
    case "cs_O": return { v: p.startOpen || s.olOpen ? "OL" : f2(S.cs) };
    case "sr_O": return { v: p.runOpen || p.startOpen ? "OL" : f2(S.cr + S.cs) };
    case "cg_O": return { v: p.grounded ? "0.84" : "OL", sub: p.grounded ? "" : "> 40 MΩ" };
    case "pr_ohm": return p.pumpRelayFault === "stuckOn" ? { v: "0.0", sub: "shorted triac / welded relay" } : { v: "OL", sub: "open, normal" };
    case "cap_F":
      if (S.inverter) return { v: "n/a", sub: "inverter drive" };
      return { v: p.cap === "good" ? f1(S.cap * 1.01) : p.cap === "weak" ? f1(S.cap * 0.78) : p.cap === "open" ? "OL" : "0.0", sub: p.cap === "shorted" ? "shorted" : "" };
    default: return { v: "---" };
  }
}

export function measure(key: string, p: ElecParams, s: ElecState, S: ElecSpec): MeterReading {
  const m = MEASUREMENTS.find((x) => x.key === key);
  if (!m) return { v: "---" };
  const revLive = canReversePolarity(S) && p.revPol && !s.elci;
  const live = s.power;
  const dead = !live && !revLive;
  if (m.unit === "Ω" || m.unit === "µF") {
    if (!dead) return { danger: live ? LIVE_OHMS : REV_OHMS };
    if (m.unit === "µF" && !s.capDis && !S.inverter) return { danger: CAP_CHARGE };
    return deadReadings(key, p, s, S);
  }
  return liveReadings(key, p, s, S, live, revLive);
}
