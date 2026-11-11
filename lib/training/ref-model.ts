/**
 * Refrigeration-side physics for the training rig. Teaching approximations,
 * not a rating program: the shape of the response is what matters.
 */
import { REFRIGERANTS, makeSatP, makeSatT } from "./refrigerants";
import type { RefKey } from "./types";
import type { RefSpec } from "./sim-spec";

export interface RefParams {
  refrig: RefKey;
  hold: boolean;
  power: boolean;
  mode: "cool" | "heat";
  /** Cabin return air °F — or chilled-water return °F on a chiller */
  cabin: number;
  /** Blower % — or loop pump flow % on a chiller */
  blower: number;
  /** Filter / return blocked % — or loop restriction % on a chiller */
  filter: number;
  seacock: boolean;
  airlock: boolean;
  strainer: number;
  foul: number;
  sw: number;
  charge: number;
  restr: number;
  ncg: number;
  rvStuck: boolean;
  /** Worn impeller / tired pump, % of flow lost */
  impeller: number;
  /** Thru-hull / inlet hose restriction, % */
  thruhull: number;
  /** Low-pressure switch condition */
  lpSwitch: "ok" | "bad";
  /** High-pressure switch condition: bad = trips with normal head, wireOff = compressor never gets a call */
  hpSwitch: "ok" | "bad" | "wireOff";
  /** Chiller flow switch stuck open */
  flowSwitchBad: boolean;
  /** Thermostat demand (false = satisfied, compressor off, blower per fan setting) */
  demand: boolean;
  /** Fan speed asked for by the keypad, % (bench = 100) */
  fan: number;
}

export const REF_DEFAULTS: RefParams = {
  refrig: "410A", hold: true, power: true, mode: "cool", cabin: 78, blower: 100, filter: 0,
  seacock: true, airlock: false, strainer: 0, foul: 0, sw: 82, charge: 100, restr: 0, ncg: 0, rvStuck: false,
  impeller: 0, thruhull: 0, lpSwitch: "ok", hpSwitch: "ok", flowSwitchBad: false, demand: true, fan: 100,
};

export const CHILLER_DEFAULTS: RefParams = { ...REF_DEFAULTS, cabin: 54 };

export interface RefModelOut {
  eff: "cool" | "heat";
  air: number;
  airEff: number;
  water: number;
  waterEff: number;
  SST: number;
  SDT: number;
  SH: number;
  SHraw: number;
  SC: number;
  flood: number;
  suctP: number;
  headP: number;
  slT: number;
  llT: number;
  amps: number;
  dischT: number;
  supply: number;
  gpm: number;
  waterOut: number | null;
  Q: number;
  over: number;
  under: number;
  r: number;
}

export interface RefDyn {
  suctP: number; headP: number; slT: number; llT: number; amps: number; dischT: number; supply: number; waterOut: number;
}

export type RefTrip = "HPF" | "LPF" | "OL" | "FLOW" | "FRZ" | null;

export const isCalling = (p: RefParams): boolean => p.power && p.demand && p.hpSwitch !== "wireOff";

export interface RefState {
  t: number;
  ice: number;
  health: number;
  trip: RefTrip;
  tripInfo?: { c: RefTrip; head: number; suct: number; t: number };
  hpT: number;
  lpT: number;
  olT: number;
  failed: boolean;
  d: RefDyn;
  m: RefModelOut | null;
  running: boolean;
}

export interface RefEngine {
  spec: RefSpec;
  refKey: RefKey;
  satP: (t: number) => number;
  satT: (p: number) => number;
  HP_CUT: number;
  LP_CUT: number;
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export function makeRefEngine(spec: RefSpec, refKey: RefKey): RefEngine {
  const ref = REFRIGERANTS[refKey];
  const satP = makeSatP(ref);
  const satT = makeSatT(ref);
  return {
    spec,
    refKey,
    satP,
    satT,
    HP_CUT: Math.round(satP(127) / 5) * 5,
    LP_CUT: Math.round(satP(6) / 5) * 5,
  };
}

export function initialRefState(p: RefParams, e: RefEngine, keep?: RefState): RefState {
  const amb = (p.cabin + p.sw) / 2;
  const eq = e.satP(amb);
  return {
    t: 0, ice: 0, health: keep ? keep.health : 100, trip: null, hpT: 0, lpT: 0, olT: 0, failed: false,
    d: { suctP: eq, headP: eq, slT: amb, llT: amb, amps: 0, dischT: amb, supply: p.cabin, waterOut: p.sw },
    m: null, running: false,
  };
}

function superheat(spec: RefSpec, eff: "cool" | "heat", under: number, over: number, r: number, airEff: number, waterEff: number, cabin: number): number {
  if (spec.metering === "captube") {
    return eff === "cool"
      ? 11 + under * 70 + r * 38 - over * 60 - (1 - airEff) * 22 + Math.max(0, cabin - 78) * 0.5
      : 10 + under * 70 + r * 38 - over * 60 - (1 - waterEff) * 14;
  }
  // TXV / EEV: valve holds ~12 °F until it is starved, blocked or the coil loses its load
  const loadLoss = eff === "cool" ? Math.max(0, 0.3 - airEff) : Math.max(0, 0.3 - waterEff);
  return 12 + Math.max(0, under - 0.2) * 120 + Math.max(0, r - 0.25) * 70 - over * 3 - loadLoss * 40;
}

export function refModel(p: RefParams, ice: number, e: RefEngine): RefModelOut {
  const spec = e.spec;
  const chiller = spec.kind === "chiller";
  const eff = p.mode === "heat" && !p.rvStuck ? "heat" : "cool";
  const air = (p.blower / 100) * (p.fan / 100) * (1 - p.filter / 100);
  const airEff = Math.max(0, air * (1 - 0.88 * ice));
  const water = (p.seacock ? 1 : 0) * (p.airlock ? 0 : 1) * (1 - p.strainer / 100) * (1 - (0.9 * p.impeller) / 100) * (1 - p.thruhull / 100);
  const waterEff = water * (1 - (0.8 * p.foul) / 100);
  const c = p.charge / 100, r = p.restr / 100, over = Math.max(0, c - 1), under = Math.max(0, 1 - c);
  const approach = chiller ? 12 : 31;
  let SST: number, SDT: number;
  if (eff === "cool") {
    SST = p.cabin - approach - (1 - airEff) * (chiller ? 30 : 38) - under * 40 + over * 12 - r * 38 + (p.sw - 82) * 0.08;
    SDT = p.sw + 17 / Math.max(waterEff, 0.05) + over * 55 - under * 10 - r * 6 + (airEff - 1) * 4;
  } else {
    SDT = p.cabin + (chiller ? 22 : 30) / Math.pow(Math.max(airEff, 0.06), 0.85) + over * 50 - under * 10 - r * 6;
    SST = p.sw - 24 - (1 - waterEff) * 45 - under * 40 + over * 10 - r * 38;
  }
  SDT = Math.min(SDT, 160);
  SST = clamp(SST, -35, SDT - 15);
  const SHraw = superheat(spec, eff, under, over, r, airEff, waterEff, p.cabin);
  const SC = clamp(10 + over * 45 - under * 40 + r * 20, 0, 40);
  const SH = Math.max(0, SHraw);
  const flood = clamp((3 - SHraw) / 14, 0, 1);
  const suctP = e.satP(SST);
  const headP = e.satP(SDT) + (p.ncg / 100) * 130;
  const RLA = spec.RLA;
  const amps = RLA * (0.55 + (0.45 * headP) / 330) * (0.8 + (0.2 * suctP) / 125) * (1 + flood * 0.08);
  const dischT = e.satT(headP) + 35 + REFRIGERANTS[e.refKey].dOff + SH * 1.2 + 8 * (headP / Math.max(suctP, 15) - 2.8);
  const Q = clamp(Math.pow(suctP / 125, 0.8) * (1 - under * 0.9) * (1 - r * 0.5) * (1 - Math.max(0, SDT - 115) / 140) * (1 - flood * 0.3), 0, 1.4);
  const dropCool = chiller ? 10 : 19, riseHeat = chiller ? 14 : 26;
  const supply = eff === "cool"
    ? Math.max(p.cabin - clamp((dropCool * Q) / Math.sqrt(Math.max(airEff, 0.25)), 0, 36), SST + (chiller ? 3 : 4))
    : Math.min(p.cabin + clamp((riseHeat * Q) / Math.sqrt(Math.max(airEff, 0.25)), 0, 60), SDT - 5);
  const gpm = spec.pumpGpm * water;
  const waterOut = water > 0.02 ? p.sw + clamp(((eff === "cool" ? 9 : -6) * Q) / water, -20, 60) : null;
  return { eff, air, airEff, water, waterEff, SST, SDT, SH, SHraw, SC, flood, suctP, headP, slT: SST + SH, llT: SDT - SC, amps, dischT, supply, gpm, waterOut, Q, over, under, r };
}

function trip(rs: RefState, c: RefTrip): void {
  if (rs.trip) return;
  rs.trip = c;
  rs.tripInfo = { c, head: rs.d.headP, suct: rs.d.suctP, t: rs.t };
}

function applySafeties(rs: RefState, p: RefParams, m: RefModelOut, e: RefEngine, dt: number): void {
  const d = rs.d;
  const chiller = e.spec.kind === "chiller";
  if (p.hold) {
    rs.hpT = 0;
    rs.lpT = 0;
    return;
  }
  if (p.hpSwitch === "bad") trip(rs, "HPF");
  if (p.lpSwitch === "bad" && rs.t > 2) trip(rs, "LPF");
  if (chiller && p.flowSwitchBad) trip(rs, "FLOW");
  if (d.headP > e.HP_CUT) {
    rs.hpT += dt;
    if (rs.hpT > 2) trip(rs, "HPF");
  } else rs.hpT = 0;
  if (d.suctP < e.LP_CUT) {
    rs.lpT += dt;
    if (rs.lpT > 45) trip(rs, "LPF");
  } else rs.lpT = Math.max(0, rs.lpT - dt);
  if (d.dischT > 265) trip(rs, "OL");
  if (chiller) {
    if (m.air < 0.25) trip(rs, "FLOW");
    if (m.eff === "cool" && (d.supply < 36 || m.SST < 26)) trip(rs, "FRZ");
  }
}

/** Advance the refrigeration state by dt simulated seconds (mutates rs.d in place for speed). */
export function refStep(rs: RefState, p: RefParams, e: RefEngine, dt: number): void {
  const m = refModel(p, rs.ice, e);
  rs.m = m;
  const running = isCalling(p) && !rs.trip && !rs.failed;
  rs.running = running;
  const d = rs.d, amb = (p.cabin + p.sw) / 2, eq = e.satP(amb);
  const k = (tau: number): number => 1 - Math.exp(-dt / tau);
  const tgt: RefDyn = running
    ? { suctP: m.suctP, headP: m.headP, slT: m.slT, llT: m.llT, amps: m.amps, dischT: m.dischT, supply: m.supply, waterOut: m.waterOut ?? p.sw }
    : { suctP: eq, headP: eq, slT: amb, llT: amb, amps: 0, dischT: amb, supply: p.cabin, waterOut: p.sw };
  d.suctP += (tgt.suctP - d.suctP) * k(running ? 20 : 45);
  d.headP += (tgt.headP - d.headP) * k(running ? 28 : 45);
  d.slT += (tgt.slT - d.slT) * k(25);
  d.llT += (tgt.llT - d.llT) * k(25);
  d.amps += (tgt.amps - d.amps) * k(2);
  d.dischT += (tgt.dischT - d.dischT) * k(running ? 40 : 200);
  d.supply += (tgt.supply - d.supply) * k(30);
  d.waterOut += (tgt.waterOut - d.waterOut) * k(15);
  if (running) {
    rs.t += dt;
    applySafeties(rs, p, m, e, dt);
    const dmg = 0.12 * Math.pow(m.flood, 1.5) + (d.dischT > 235 ? (d.dischT - 235) * 0.01 : 0);
    rs.health = Math.max(0, rs.health - dmg * dt);
    if (rs.health <= 0) rs.failed = true;
  }
  const freezing = e.spec.kind === "chiller" ? 30 : 32;
  if (running && m.eff === "cool" && m.SST < freezing) rs.ice = Math.min(1, rs.ice + ((freezing - m.SST) / (12 * 1500)) * dt);
  else if (rs.ice > 0 && (!running || m.SST > freezing + 1 || m.eff === "heat")) rs.ice = Math.max(0, rs.ice - dt / (running ? 1100 : 500));
  if (rs.trip === "OL") {
    rs.olT += dt;
    if (rs.olT > 180 && d.dischT < 170) {
      rs.trip = null;
      rs.olT = 0;
    }
  }
}

export function resetTrip(rs: RefState): void {
  rs.trip = null;
  rs.hpT = 0;
  rs.lpT = 0;
  rs.olT = 0;
}
