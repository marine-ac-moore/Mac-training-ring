/**
 * Electrical side of the training rig, built around the control board the way
 * Dometic teaches it (DX Electronic Controls class, Dec 2026): breaker → board
 * terminal strip → relay outputs → compressor (overload, run cap, start
 * assist), blower (AC cap or DC 10 V), pump (direct or pump relay panel),
 * HP/LP switches and the display on its cable. The meter is two probes on
 * named nets; resistance is solved over the component graph with power off.
 */
import type { ElecSpec } from "./sim-spec";

export type Tri = "ok" | "open" | "welded";

export interface ElecParams {
  hold: boolean;
  vPct: number;
  call: boolean;
  breaker: boolean;
  revPol: boolean;
  loose: boolean;
  undersized: boolean;
  /* --- board --- */
  boardPsu: "ok" | "dead";
  mov: "ok" | "burnt";
  relay: Tri;
  fanRelay: Tri;
  pumpRelay: boolean;
  valveCoil: "ok" | "open";
  cwJumperCut: boolean;
  softStart: "ok" | "failed";
  /* --- display --- */
  displayCable: "ok" | "bad";
  cable: "ok" | "crossed" | "open";
  display: "ok" | "dead";
  twoDisplays: boolean;
  /* --- switches --- */
  hps: "closed" | "switch" | "wire" | "water" | "air";
  lps: "closed" | "open";
  hpsPlugReversed: boolean;
  /* --- compressor --- */
  cap: "good" | "weak" | "open" | "shorted";
  overload: "ok" | "open" | "weak";
  ptcr: "ok" | "open";
  startRelay: Tri;
  startCap: "good" | "open" | "blown";
  startOpen: boolean;
  runOpen: boolean;
  grounded: boolean;
  compWireOff: boolean;
  seized: boolean;
  /* --- blower --- */
  fanCap: "good" | "weak" | "open";
  fanLoom: "ok" | "loose";
  fanMotor: "ok" | "open";
  dcSupply: "ok" | "no10v";
  /* --- pump --- */
  pumpMotor: "ok" | "open";
  pumpCap: "good" | "open";
  pumpRelayFault: "ok" | "noPower" | "trigger" | "open" | "stuckOn" | "fuse";
  phantomVolts: boolean;
  /* --- tech's tools (not faults) --- */
  fanManual: boolean;
  jComp: boolean;
  jFan: boolean;
  jOverload: boolean;
  jHps: boolean;
  jPrpTrig: boolean;
  jPrpPump: boolean;
  swapDisplay: boolean;
  swapCable: boolean;
}

export const ELEC_DEFAULTS: ElecParams = {
  hold: true, vPct: 100, call: true, breaker: true, revPol: false, loose: false, undersized: false,
  boardPsu: "ok", mov: "ok", relay: "ok", fanRelay: "ok", pumpRelay: false, valveCoil: "ok", cwJumperCut: false, softStart: "ok",
  displayCable: "ok", cable: "ok", display: "ok", twoDisplays: false,
  hps: "closed", lps: "closed", hpsPlugReversed: false,
  cap: "good", overload: "ok", ptcr: "ok", startRelay: "ok", startCap: "good", startOpen: false, runOpen: false, grounded: false, compWireOff: false, seized: false,
  fanCap: "good", fanLoom: "ok", fanMotor: "ok", dcSupply: "ok",
  pumpMotor: "ok", pumpCap: "good", pumpRelayFault: "ok", phantomVolts: true,
  fanManual: false, jComp: false, jFan: false, jOverload: false, jHps: false, jPrpTrig: false, jPrpPump: false, swapDisplay: false, swapCable: false,
};

/** What this unit's compressor and blower are built with. */
export interface Hardware {
  /** scroll compressors use a start relay + start capacitor (CSR); rotary 16K+ use a PTCR */
  startAssist: "none" | "ptcr" | "relay";
  dcBlower: boolean;
  /** pump wired through a shared pump relay panel */
  prp: boolean;
  /** board output type for the compressor */
  triac: boolean;
}

export type CompMode = "off" | "run" | "lr" | "ol" | "dead" | "nowire";
export type BoardCode = "" | "HPF" | "LPF" | "LO AC";

export interface ElecState {
  brkTrip: boolean;
  elci: boolean;
  olOpen: boolean;
  heat: number;
  brkT: number;
  pumpNF: number;
  code: BoardCode;
  capDis: boolean;
  strikes: number;
  I: { comp: number; fan: number; pump: number };
  Vs: number;
  Vt: number;
  It: number;
  Rl: number;
  mode: CompMode;
  power: boolean;
  boardOn: boolean;
  displayLit: boolean;
  callSeen: boolean;
  compCmd: boolean;
  compPowered: boolean;
  cLive: boolean;
  fanCmd: boolean;
  fanPowered: boolean;
  fanRun: boolean;
  pumpCmd: boolean;
  prpOut: boolean;
  pumpPowered: boolean;
  pumpRun: boolean;
  valveOn: boolean;
  hpsOpen: boolean;
  /** seconds the compressor has run since the last start (for pressure-driven HPS) */
  runT: number;
  /** seconds the start cap has been left in circuit by a welded relay */
  startCapT: number;
  lastCall: boolean;
}

export function initialElecState(keepStrikes?: number): ElecState {
  return {
    brkTrip: false, elci: false, olOpen: false, heat: 0, brkT: 0, pumpNF: 0, code: "", capDis: false,
    strikes: keepStrikes ?? 0, I: { comp: 0, fan: 0, pump: 0 }, Vs: 0, Vt: 0, It: 0, Rl: 0.15, mode: "off", power: false,
    boardOn: false, displayLit: false, callSeen: false, compCmd: false, compPowered: false, cLive: false, fanCmd: false, fanPowered: false, fanRun: false,
    pumpCmd: false, prpOut: false, pumpPowered: false, pumpRun: false, valveOn: false, hpsOpen: false, runT: 0, startCapT: 0, lastCall: true,
  };
}

export const canReversePolarity = (S: ElecSpec): boolean => S.nom < 200 && S.phase === 1;

/** Dometic low-voltage cut: 85 VAC on 115 V boards, 170 VAC on 230 V (DDC / Smart Touch monitor). */
const lacLimit = (S: ElecSpec): number => (S.nom < 200 ? 85 : 170);

function logic(p: ElecParams, s: ElecState, S: ElecSpec, H: Hardware): void {
  s.boardOn = s.power && p.boardPsu === "ok";
  const cableOk = p.swapCable || (p.cable === "ok" && p.displayCable === "ok");
  s.displayLit = s.boardOn && (p.swapDisplay || p.display === "ok") && cableOk && !p.twoDisplays;
  s.callSeen = s.boardOn && p.call && s.displayLit;
  s.hpsOpen = p.hps === "switch" || p.hps === "wire" || ((p.hps === "water" || p.hps === "air") && s.runT > 45);
  const lac = s.boardOn && s.Vs < lacLimit(S);
  if (s.boardOn && !p.jHps && !p.hpsPlugReversed && s.hpsOpen && s.callSeen) s.code = "HPF";
  else if (s.boardOn && !p.jHps && p.lps === "open" && s.callSeen) s.code = "LPF";
  else if (lac) s.code = "LO AC";
  else if (!s.callSeen || p.jHps) s.code = s.code === "HPF" || s.code === "LPF" ? (s.callSeen ? s.code : "") : "";
  const lockout = s.code === "HPF" || s.code === "LPF" || s.code === "LO AC";
  const switchBlocks = p.hpsPlugReversed && !p.jHps;
  s.compCmd = s.boardOn && ((s.callSeen && !lockout && !p.cwJumperCut && !switchBlocks && p.relay === "ok" && p.softStart === "ok") || p.relay === "welded");
  s.compPowered = (s.compCmd || (p.jComp && s.boardOn && p.softStart === "ok")) && !p.compWireOff;
  s.cLive = s.compPowered && ((p.overload !== "open" && !s.olOpen) || p.jOverload);
  s.fanCmd = s.boardOn && (s.callSeen || (p.fanManual && s.displayLit)) && p.fanRelay !== "open";
  s.fanPowered = s.fanCmd || (p.fanRelay === "welded" && s.boardOn) || (p.jFan && s.boardOn);
  s.fanRun = s.fanPowered && p.fanLoom === "ok" && p.fanMotor === "ok" && (H.dcBlower ? p.dcSupply === "ok" && s.fanCmd : p.fanCap !== "open");
  s.pumpCmd = s.boardOn && s.compCmd && !p.pumpRelay;
  if (H.prp) {
    const trig = s.pumpCmd || p.jPrpTrig;
    const f = p.pumpRelayFault;
    s.prpOut = f === "stuckOn" ? true : f === "noPower" || f === "open" || f === "fuse" ? false : f === "trigger" ? p.jPrpTrig : trig;
    s.pumpPowered = (s.prpOut && f !== "noPower") || (p.jPrpPump && f !== "noPower");
  } else {
    s.prpOut = false;
    s.pumpPowered = s.pumpCmd || p.jPrpPump;
  }
  s.pumpRun = s.pumpPowered && p.pumpMotor === "ok" && p.pumpCap !== "open";
  s.valveOn = s.boardOn && s.callSeen && p.valveCoil === "ok" && false;
}

function solveCurrents(p: ElecParams, s: ElecState, S: ElecSpec, H: Hardware): void {
  let Vt = s.Vs, Ic = 0, mode: CompMode = "off";
  for (let i = 0; i < 4; i++) {
    const low = Vt < 0.8 * S.nom;
    const startFail = !S.inverter && (
      p.cap === "open" || p.cap === "shorted" ||
      (H.startAssist === "ptcr" && p.ptcr === "open") ||
      (H.startAssist === "relay" && (p.startRelay === "open" || p.startCap !== "good")) ||
      p.startOpen || low);
    if (!s.cLive || (p.grounded && !p.hold && s.elci)) { Ic = 0; mode = s.compPowered && (s.olOpen || p.overload === "open") && !p.jOverload ? "ol" : s.compPowered && p.compWireOff ? "nowire" : "off"; }
    else if (p.compWireOff) { Ic = 0; mode = "nowire"; }
    else if (p.runOpen) { Ic = 0; mode = "dead"; }
    else if (p.seized || startFail) { Ic = S.LRA * (Vt / S.nom) * (p.cap === "shorted" ? 1.1 : 1); mode = "lr"; }
    else { Ic = S.RLA * (p.cap === "weak" && !S.inverter ? 1.22 : 1) * (S.nom / Math.max(Vt, 1)); mode = "run"; }
    const If = s.fanRun ? S.FLA * (H.dcBlower ? 0.55 : p.fanCap === "weak" ? 0.8 : 1) * (Vt / S.nom) : 0;
    const Ip = s.pumpRun ? S.PA * (Vt / S.nom) : 0;
    Vt = s.Vs - (Ic + If + Ip) * s.Rl;
    s.I = { comp: Ic, fan: If, pump: Ip };
  }
  s.Vt = Vt;
  s.mode = mode;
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
  const trip = p.overload === "weak" ? 0.45 : 1;
  if (!s.olOpen && s.heat >= trip && !p.hold) s.olOpen = true;
  s.heat = Math.min(s.heat, 1.3);
  if (s.olOpen) { s.heat -= dt / 150; if (s.heat <= 0.3 * trip) s.olOpen = false; }
  if (s.It > S.BRK) { s.brkT += dt * ((s.It / S.BRK) ** 2 - 1); if (s.brkT > 40 && !p.hold) s.brkTrip = true; }
  else s.brkT = Math.max(0, s.brkT - dt * 0.05);
  if (s.mode === "run" && s.I.pump === 0 && s.callSeen && S.PA > 0) { s.pumpNF += dt; if (s.pumpNF > 75 && !p.hold) { s.code = "HPF"; } }
  else if (s.I.pump > 0) s.pumpNF = Math.max(0, s.pumpNF - dt);
  s.runT = s.mode === "run" ? s.runT + dt : 0;
  if (p.startRelay === "welded" && s.mode === "run" && p.startCap === "good") { s.startCapT += dt; if (s.startCapT > 60 && !p.hold) p.startCap = "blown"; }
}

/** Advance the electrical state by dt simulated seconds (mutates s, and p.startCap when a welded relay cooks it). */
export function elecStep(s: ElecState, p: ElecParams, S: ElecSpec, H: Hardware, dt: number): void {
  if (!canReversePolarity(S)) p.revPol = false;
  if (!p.call && s.lastCall) { s.code = ""; s.pumpNF = 0; }
  s.lastCall = p.call;
  if (!p.breaker) { s.code = ""; s.pumpNF = 0; }
  s.Vs = (S.src * p.vPct) / 100;
  s.power = p.breaker && !s.brkTrip && !s.elci;
  s.Rl = 0.15 + (p.loose ? 0.9 : 0) + (p.undersized ? 0.5 : 0);
  if (s.power) {
    logic(p, s, S, H);
    if (s.cLive && p.grounded && !p.hold) s.elci = true;
    solveCurrents(p, s, S, H);
  } else {
    s.boardOn = s.displayLit = s.callSeen = s.compCmd = s.compPowered = s.cLive = s.fanCmd = s.fanPowered = s.fanRun = s.pumpCmd = s.prpOut = s.pumpPowered = s.pumpRun = false;
    s.Vt = 0; s.I = { comp: 0, fan: 0, pump: 0 }; s.mode = "off";
  }
  s.It = s.I.comp + s.I.fan + s.I.pump;
  heatAndTrips(p, s, S, dt);
  if (s.power) s.capDis = false;
}

/* ------------------------------------------------------------------ nets & meter */

export type MeterFn = "VAC" | "VDC" | "Ω" | "µF" | "A";

export interface NetDef {
  id: string;
  label: string;
  group: string;
}

export const NETS: readonly NetDef[] = [
  { id: "SHORE_L1", label: "Shore inlet L1 (hot)", group: "Shore / panel" },
  { id: "SHORE_N", label: "Shore inlet neutral / L2", group: "Shore / panel" },
  { id: "GND", label: "Ground (green)", group: "Shore / panel" },
  { id: "BRK", label: "A/C breaker output", group: "Shore / panel" },
  { id: "TB_L1", label: "Unit terminal block L1", group: "Shore / panel" },
  { id: "TB_L2", label: "Unit terminal block L2 / N", group: "Shore / panel" },
  { id: "B_L1", label: "Board strip: L1 (power in)", group: "Control board" },
  { id: "B_L2", label: "Board strip: L2 / N", group: "Control board" },
  { id: "B_COMP", label: "Board strip: COMP L1 (output)", group: "Control board" },
  { id: "B_FAN", label: "Board strip: FAN L1 (output)", group: "Control board" },
  { id: "B_PUMP", label: "Board strip: PUMP L1 (output)", group: "Control board" },
  { id: "B_VAL", label: "Board strip: VALVE L1 (output)", group: "Control board" },
  { id: "HPS_1", label: "HP switch, board side", group: "Switches" },
  { id: "HPS_2", label: "HP switch, other terminal", group: "Switches" },
  { id: "LPS_1", label: "LP switch, board side", group: "Switches" },
  { id: "LPS_2", label: "LP switch, other terminal", group: "Switches" },
  { id: "DC_NC", label: "DC fan header: 10 V (red)", group: "Blower" },
  { id: "DC_CTRL", label: "DC fan header: signal 0–10 V (yellow)", group: "Blower" },
  { id: "DC_GND", label: "DC fan header: ground (black)", group: "Blower" },
  { id: "FAN_M", label: "Blower motor terminal (after the loom)", group: "Blower" },
  { id: "FCAP_1", label: "Blower capacitor, terminal 1", group: "Blower" },
  { id: "FCAP_2", label: "Blower capacitor, terminal 2", group: "Blower" },
  { id: "OL_1", label: "Thermal overload: lead side", group: "Compressor" },
  { id: "C", label: "Compressor C (common, after overload)", group: "Compressor" },
  { id: "R", label: "Compressor R (run)", group: "Compressor" },
  { id: "S", label: "Compressor S (start)", group: "Compressor" },
  { id: "CAP_1", label: "Run capacitor: C / common terminal", group: "Compressor" },
  { id: "CAP_2", label: "Run capacitor: HERM terminal", group: "Compressor" },
  { id: "PTC_1", label: "PTCR terminal 1", group: "Compressor" },
  { id: "PTC_2", label: "PTCR terminal 2", group: "Compressor" },
  { id: "SR_1", label: "Start relay terminal 1 (black)", group: "Compressor" },
  { id: "SR_2", label: "Start relay terminal 2 (pink)", group: "Compressor" },
  { id: "SR_5", label: "Start relay terminal 5 (purple)", group: "Compressor" },
  { id: "SCAP_1", label: "Start capacitor terminal 1", group: "Compressor" },
  { id: "SCAP_2", label: "Start capacitor terminal 2", group: "Compressor" },
  { id: "PUMP_M", label: "Pump motor terminal", group: "Pump" },
  { id: "PRP_AC_L1", label: "Pump relay panel: AC L1 in", group: "Pump" },
  { id: "PRP_AC_L2", label: "Pump relay panel: AC L2 in", group: "Pump" },
  { id: "PRP_A", label: "Pump relay panel: trigger A (this unit)", group: "Pump" },
  { id: "PRP_B", label: "Pump relay panel: trigger B (this unit)", group: "Pump" },
  { id: "PRP_PMP_L1", label: "Pump relay panel: PMP L1 out", group: "Pump" },
  { id: "PRP_PMP_L2", label: "Pump relay panel: PMP L2 out", group: "Pump" },
  { id: "VAL_2", label: "Reversing valve coil, L2 side", group: "Control board" },
];

export const netById = (id: string): NetDef | undefined => NETS.find((n) => n.id === id);

type Side = "L1" | "L2" | "G" | "F" | "PH" | "DC10" | "DCS" | "DCG";

/** Which conductor each net sits on right now. */
function sides(p: ElecParams, s: ElecState, S: ElecSpec, H: Hardware): Record<string, Side> {
  const hi = S.nom >= 200;
  const live = s.power;
  const rev = canReversePolarity(S) && p.revPol;
  const srcL1: Side = rev ? "L2" : "L1", srcN: Side = rev ? "L1" : "L2";
  const r: Record<string, Side> = {
    SHORE_L1: srcL1, SHORE_N: srcN, GND: "G",
    BRK: live || (rev && !s.elci) ? srcL1 : "F",
    TB_L1: live ? srcL1 : rev && !s.elci && p.breaker === false ? "F" : rev && !s.elci ? "L1" : "F",
    TB_L2: live ? srcN : rev && !s.elci ? "L1" : "F",
  };
  if (rev && !live && !s.elci) { r.TB_L1 = "F"; r.TB_L2 = "L1"; }
  const b = (on: boolean, ph = false): Side => (!live ? "F" : on ? "L1" : ph && p.phantomVolts && H.triac ? "PH" : "F");
  r.B_L1 = live ? "L1" : r.TB_L1;
  r.B_L2 = live ? "L2" : r.TB_L2;
  r.B_COMP = b(s.compPowered || (s.compCmd && p.compWireOff), true);
  r.OL_1 = b(s.compPowered);
  r.C = b(s.cLive);
  r.R = live && !p.runOpen ? "L2" : "F";
  r.S = live && p.cap !== "open" && !p.startOpen ? "L2" : "F";
  r.CAP_1 = r.C; r.CAP_2 = live ? "L2" : "F";
  r.PTC_1 = r.C; r.PTC_2 = r.S;
  r.SR_1 = r.CAP_2; r.SR_2 = r.S; r.SR_5 = r.C; r.SCAP_1 = r.SR_1; r.SCAP_2 = r.S;
  r.B_FAN = b(s.fanPowered, true);
  r.FAN_M = b(s.fanPowered && p.fanLoom === "ok");
  r.FCAP_1 = r.FAN_M; r.FCAP_2 = live ? "L2" : "F";
  r.B_PUMP = b(s.pumpCmd, true);
  r.PUMP_M = b(s.pumpPowered);
  r.PRP_AC_L1 = live && p.pumpRelayFault !== "noPower" ? "L1" : "F";
  r.PRP_AC_L2 = live && p.pumpRelayFault !== "noPower" ? "L2" : "F";
  r.PRP_A = b((s.pumpCmd && p.pumpRelayFault !== "trigger") || p.jPrpTrig);
  r.PRP_B = live ? "L2" : "F";
  r.PRP_PMP_L1 = b(s.prpOut && p.pumpRelayFault !== "fuse");
  r.PRP_PMP_L2 = live && p.pumpRelayFault !== "noPower" ? "L2" : "F";
  r.B_VAL = b(s.valveOn, true);
  r.VAL_2 = live ? "L2" : "F";
  r.HPS_1 = b(s.boardOn);
  r.HPS_2 = b(s.boardOn && !s.hpsOpen && p.hps !== "wire");
  r.LPS_1 = b(s.boardOn);
  r.LPS_2 = b(s.boardOn && p.lps === "closed");
  r.DC_GND = "DCG";
  r.DC_NC = s.boardOn && p.dcSupply === "ok" ? "DC10" : "F";
  r.DC_CTRL = s.boardOn && s.fanCmd ? "DCS" : "F";
  if (hi) { /* 230 V: both legs are ~115 to ground; handled in reading() */ }
  return r;
}

export interface MeterReading {
  v?: string;
  sub?: string;
  danger?: string;
}

const LIVE_OHMS = "This circuit is live. Never take resistance or capacitance readings with power on: you can blow the meter fuse, damage the meter and get hurt. Breaker off, verify dead, then test.";
const REV_OHMS = "Breaker is OFF but this circuit is still live: reverse polarity means the single-pole breaker opened the neutral and the hot conductor still runs to the unit. Verify dead to ground before any resistance test.";
const CAP_CHARGE = "The run capacitor can hold a charge after the breaker is off. Discharge it through a 20,000-ohm resistor before you test it.";

const f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);
const f2 = (v: number): string => (Math.round(v * 100) / 100).toFixed(2);
const noise = (): number => (Math.random() - 0.5) * 0.3;

/** Resistance graph edges with power off: [a, b, ohms] (Infinity = open). */
function edges(p: ElecParams, s: ElecState, S: ElecSpec, H: Hardware): [string, string, number][] {
  const OL = Infinity;
  const olInternal = s.olOpen && !p.jOverload;
  const e: [string, string, number][] = [
    ["SHORE_L1", "BRK", p.breaker ? 0.05 : OL], ["BRK", "TB_L1", 0.05], ["TB_L1", "B_L1", 0.02], ["SHORE_N", "TB_L2", 0.05], ["TB_L2", "B_L2", 0.02],
    ["B_L1", "B_COMP", p.relay === "welded" || p.jComp ? 0.1 : OL],
    ["B_L1", "B_FAN", p.fanRelay === "welded" || p.jFan ? 0.1 : OL],
    ["B_COMP", "OL_1", p.compWireOff ? OL : 0.05],
    ["OL_1", "C", p.overload === "open" || olInternal ? (p.jOverload ? 0.05 : OL) : 0.4],
    ["C", "R", p.runOpen || olInternal ? OL : S.cr], ["C", "S", p.startOpen || olInternal ? OL : S.cs],
    ["C", "GND", p.grounded ? 0.8 : OL],
    ["CAP_1", "C", 0.05], ["CAP_2", "R", 0.05], ["CAP_1", "CAP_2", p.cap === "shorted" ? 0.2 : OL],
    ["S", "CAP_2", H.startAssist === "none" ? OL : OL],
    ["PTC_1", "C", H.startAssist === "ptcr" ? 0.05 : OL], ["PTC_1", "PTC_2", H.startAssist === "ptcr" ? (p.ptcr === "open" ? OL : 37) : OL], ["PTC_2", "S", H.startAssist === "ptcr" ? 0.05 : OL],
    ["SR_1", "SR_2", H.startAssist === "relay" ? (p.startRelay === "open" ? OL : 0.3) : OL], ["SR_2", "SR_5", H.startAssist === "relay" ? 1500 : OL],
    ["SCAP_1", "SCAP_2", H.startAssist === "relay" && p.startCap === "blown" ? OL : OL],
    ["HPS_1", "HPS_2", s.hpsOpen || p.hps === "wire" ? OL : 0.3], ["LPS_1", "LPS_2", p.lps === "open" ? OL : 0.3],
    ["B_FAN", "FAN_M", p.fanLoom === "loose" ? OL : 0.05], ["FAN_M", "B_L2", p.fanMotor === "open" ? OL : H.dcBlower ? 2200 : 18],
    ["FCAP_1", "FCAP_2", p.fanCap === "open" ? OL : OL],
    ["B_PUMP", H.prp ? "PRP_A" : "PUMP_M", 0.05], ["PRP_AC_L1", "PRP_PMP_L1", p.pumpRelayFault === "stuckOn" ? 0.2 : OL], ["PRP_PMP_L1", "PUMP_M", H.prp ? 0.05 : OL],
    ["PUMP_M", "B_L2", p.pumpMotor === "open" ? OL : 12],
    ["B_VAL", "VAL_2", p.valveCoil === "open" ? OL : 42], ["VAL_2", "B_L2", 0.05],
    ["DC_GND", "GND", 0.01],
  ];
  return e;
}

function pathOhms(a: string, b: string, es: [string, string, number][]): number {
  const dist: Record<string, number> = { [a]: 0 };
  const done = new Set<string>();
  for (;;) {
    let cur: string | null = null;
    for (const k of Object.keys(dist)) if (!done.has(k) && (cur === null || dist[k] < dist[cur])) cur = k;
    if (cur === null) break;
    if (cur === b) return dist[cur];
    done.add(cur);
    for (const [x, y, r] of es) {
      if (r === Infinity) continue;
      const o = x === cur ? y : y === cur ? x : null;
      if (o && (dist[o] === undefined || dist[cur] + r < dist[o])) dist[o] = dist[cur] + r;
    }
  }
  return Infinity;
}

/** Clamp meter: amps in the conductor that lands on this net. */
function clampAmps(net: string, s: ElecState): number | null {
  if (["C", "OL_1", "B_COMP", "CAP_1", "SR_5", "PTC_1"].includes(net)) return s.I.comp;
  if (["FAN_M", "B_FAN", "FCAP_1"].includes(net)) return s.I.fan;
  if (["PUMP_M", "B_PUMP", "PRP_PMP_L1"].includes(net)) return s.I.pump;
  if (["TB_L1", "B_L1", "BRK", "SHORE_L1", "TB_L2", "SHORE_N", "B_L2"].includes(net)) return s.It;
  if (net === "PRP_AC_L1") return s.I.pump;
  return null;
}

/** Read the meter with probe A on net `a`, probe B on net `b`. */
export function measure(fn: MeterFn, a: string, b: string, p: ElecParams, s: ElecState, S: ElecSpec, H: Hardware): MeterReading {
  if (!a) return { v: "---", sub: "put probe A on a point" };
  const rev = canReversePolarity(S) && p.revPol && !s.elci;
  const anyLive = s.power || rev;
  if (fn === "A") {
    const amps = clampAmps(a, s);
    return amps === null ? { v: "0.00", sub: "no current path here" } : { v: f2(amps) };
  }
  if (!b) return { v: "---", sub: "put probe B on a second point" };
  if (fn === "Ω" || fn === "µF") {
    if (anyLive) return { danger: s.power ? LIVE_OHMS : REV_OHMS };
    if (fn === "µF") {
      const capPair = (x: string, y: string): boolean => (a === x && b === y) || (a === y && b === x);
      if (capPair("CAP_1", "CAP_2")) {
        if (S.inverter) return { v: "n/a", sub: "inverter drive, no run cap" };
        if (!s.capDis) return { danger: CAP_CHARGE };
        return { v: p.cap === "good" ? f1(S.cap * 1.01) : p.cap === "weak" ? f1(S.cap * 0.78) : p.cap === "open" ? "OL" : "0.0", sub: p.cap === "shorted" ? "shorted" : p.cap === "weak" ? `rated ${S.cap} µF` : "" };
      }
      if (capPair("SCAP_1", "SCAP_2")) return H.startAssist === "relay" ? { v: p.startCap === "good" ? f1(S.cap * 3.2) : "OL", sub: p.startCap === "blown" ? "blew its oil out: change the start relay too" : "bleed resistor removed" } : { v: "---", sub: "no start capacitor on this unit" };
      if (capPair("FCAP_1", "FCAP_2")) return { v: p.fanCap === "good" ? "5.0" : p.fanCap === "weak" ? "3.1" : "OL", sub: "blower cap, rated 5 µF" };
      return { v: "0.0", sub: "not across a capacitor" };
    }
    const es = edges(p, s, S, H);
    const r = pathOhms(a, b, es);
    if (r === Infinity) return { v: "OL", sub: "open" };
    return { v: r >= 100 ? String(Math.round(r)) : f2(r), sub: r < 1 ? "continuity" : "" };
  }
  const sd = sides(p, s, S, H);
  const sa = sd[a] ?? "F", sb = sd[b] ?? "F";
  if (fn === "VDC") {
    const dc = (x: Side): number => (x === "DC10" ? 10 : x === "DCS" ? 2 + (s.fanRun ? 7.5 : 0) : 0);
    if ((sa === "DCG" || sa === "G" || sb === "DCG" || sb === "G") && (sa.startsWith("DC") || sb.startsWith("DC"))) return { v: f1(Math.abs(dc(sa) - dc(sb)) + noise() * 0.1), sub: sa === "DCS" || sb === "DCS" ? "speed signal" : "" };
    return { v: "0.0", sub: sa === "L1" || sb === "L1" ? "AC on these points: use VAC" : "" };
  }
  const vt = s.power ? s.Vt : rev ? s.Vs : 0;
  const hi = S.nom >= 200;
  const toG = (x: Side): number => (x === "L1" ? (hi ? vt / 2 : vt) : x === "L2" ? (hi ? vt / 2 : 0) : x === "PH" ? s.Vs * 0.3 : 0);
  let v: number;
  if (sa === "G" || sb === "G" || sa === "DCG" || sb === "DCG") v = toG(sa === "G" || sa === "DCG" ? sb : sa);
  else if ((sa === "L1" && sb === "L2") || (sa === "L2" && sb === "L1")) v = vt;
  else if (sa === "PH" || sb === "PH") v = (sa === "L2" || sb === "L2") ? s.Vs * 0.3 : 0;
  else v = 0;
  const sub = sa === "PH" || sb === "PH" ? "no load on this output: triac leakage, not real power" : a === "SHORE_N" && b === "GND" && rev ? "neutral is hot: reverse polarity" : "";
  return { v: f1(v + (v > 0 ? noise() : Math.abs(noise()) * 0.3)), sub };
}

/** Things a tech can look at without a meter. */
export type Inspect = "led" | "cable" | "jp1" | "loom" | "hpsPlug" | "mov" | "cap" | "box" | "overload" | "prpLeds" | "fault";

export function inspect(what: Inspect, p: ElecParams, s: ElecState, H: Hardware): string {
  switch (what) {
    case "led": return !s.power ? "No power to the box." : p.boardPsu === "dead" ? "POWER LED dark with the breaker on: the board's supply is gone. Check L1–L2 at the strip first; if it reads line voltage, the board is dead." : "POWER LED lit on the board.";
    case "fault": return s.code ? `Board / display shows ${s.code}.` : s.displayLit ? "No fault code." : "Display is dark.";
    case "cable": return p.twoDisplays ? "Two display cables are plugged into the board. Only one display type at a time: the other jack must be empty." : p.cable === "crossed" ? "RJ45 pins are crossed on one end of the cable (wrong crimp). Re-terminate or replace." : p.cable === "open" || p.displayCable === "bad" ? "Green corrosion in the RJ jack, one pin bent. Clean, re-seat, then swap a known-good cable." : "Cable seats cleanly, pins straight, no corrosion.";
    case "jp1": return p.cwJumperCut ? "JP1 (CW) jumper is cut: the board thinks it is a chilled-water air handler and will never energize the compressor. Reconnect it on a DX unit." : "JP1 (CW) jumper intact: DX mode.";
    case "loom": return p.fanLoom === "loose" ? "Butt connector on the blower loom pulls apart in your hand." : "Loom and butt connectors tight.";
    case "hpsPlug": return p.hpsPlugReversed ? "HP/LP plug is on the board header backwards. Flip it." : "HP/LP plug seated the right way round.";
    case "mov": return p.mov === "burnt" ? "MOV on the board is burnt / split open. It is not a fuse: the board took a damaging voltage spike (275 V continuous, 700 V clamp). Find the spike source, then replace the board." : "MOV intact.";
    case "cap": return p.cap === "shorted" ? "Run cap top is swollen and there is oil on it." : p.cap === "open" ? "Run cap looks brand new. Many open caps do." : "Run cap looks normal.";
    case "box": return p.loose ? "Discolored terminal and melted insulation on the L1 lug: heat from a loose connection." : p.cap === "shorted" ? "Oil sprayed inside the box from the run cap." : "Box dry, terminals clean.";
    case "overload": return s.olOpen ? "Compressor shell is hot. Let it cool before you judge the overload: a tripped overload never shows on the display." : p.overload === "open" ? "Overload cold and the compressor silent." : "Overload warm, normal.";
    case "prpLeds": return !H.prp ? "No pump relay panel on this install." : p.pumpRelayFault === "noPower" ? "Pump relay POWER LED dark." : `POWER LED lit · PUMP LED ${s.prpOut ? "lit" : "dark"}.`;
    default: return "";
  }
}

/** Build the hardware profile for a unit. */
export function hardwareFor(opts: { compressor: string; btu: number; dcBlower: boolean; prp: boolean; triac: boolean; inverter: boolean }): Hardware {
  const startAssist: Hardware["startAssist"] = opts.inverter ? "none" : opts.compressor === "scroll" || opts.compressor === "reciprocating" ? "relay" : opts.btu >= 16000 ? "ptcr" : "none";
  return { startAssist, dcBlower: opts.dcBlower, prp: opts.prp, triac: opts.triac };
}
