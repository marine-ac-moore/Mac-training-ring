/** Chilled-water air handler mini-sim: water in, air out, no refrigerant. */

export interface CwahParams {
  power: boolean;
  mode: "cool" | "heat";
  cabin: number;
  /** Loop supply water °F arriving at the air handler */
  cwIn: number;
  /** Loop flow at this handler, % of design */
  flow: number;
  valve: "auto" | "open" | "closed";
  blower: number;
  filter: number;
  /** Air trapped in the top of the coil */
  airBound: boolean;
  drainClog: number;
  /** Thermostat calling */
  call: boolean;
}

export const CWAH_DEFAULTS: CwahParams = {
  power: true, mode: "cool", cabin: 78, cwIn: 45, flow: 100, valve: "auto", blower: 100, filter: 0, airBound: false, drainClog: 0, call: true,
};

export interface CwahOut {
  valveOpen: boolean;
  flowEff: number;
  airEff: number;
  supply: number;
  waterOut: number;
  gpm: number;
  cfm: number;
  Q: number;
  condensate: number;
  sweating: boolean;
}

export interface CwahState {
  t: number;
  pan: number;
  d: { supply: number; waterOut: number };
}

export interface CwahSpec {
  loopGpm: number;
  cfm: number;
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export function initialCwahState(p: CwahParams): CwahState {
  return { t: 0, pan: 0, d: { supply: p.cabin, waterOut: p.cwIn } };
}

export function cwahModel(p: CwahParams, spec: CwahSpec): CwahOut {
  const valveOpen = p.power && (p.valve === "open" || (p.valve === "auto" && p.call));
  const flowEff = valveOpen ? (p.flow / 100) * (p.airBound ? 0.25 : 1) : 0;
  const airEff = p.power ? (p.blower / 100) * (1 - p.filter / 100) : 0;
  const cool = p.mode === "cool";
  const dT = cool ? p.cabin - p.cwIn : p.cwIn - p.cabin;
  const Q = clamp(Math.sqrt(flowEff) * Math.pow(airEff, 0.6) * clamp(dT / 33, 0, 1.5), 0, 1.3);
  const swing = clamp((20 * Q) / Math.sqrt(Math.max(airEff, 0.2)), 0, Math.max(0, dT - 3));
  const supply = cool ? p.cabin - swing : p.cabin + swing;
  const waterRise = flowEff > 0.02 ? clamp((10 * Q) / flowEff, 0, 25) : 0;
  const waterOut = cool ? p.cwIn + waterRise : p.cwIn - waterRise;
  const condensate = cool && airEff > 0.05 ? clamp((supply < 58 ? (58 - supply) / 10 : 0) * airEff, 0, 1) : 0;
  const sweating = cool && flowEff > 0.05 && airEff < 0.15;
  return { valveOpen, flowEff, airEff, supply, waterOut, gpm: spec.loopGpm * flowEff, cfm: spec.cfm * airEff, Q, condensate, sweating };
}

export function cwahStep(s: CwahState, p: CwahParams, spec: CwahSpec, dt: number): CwahOut {
  const m = cwahModel(p, spec);
  const k = (tau: number): number => 1 - Math.exp(-dt / tau);
  s.d.supply += (m.supply - s.d.supply) * k(25);
  s.d.waterOut += (m.waterOut - s.d.waterOut) * k(15);
  if (p.power) s.t += dt;
  const fill = m.condensate * (p.drainClog / 100) * dt / 900;
  s.pan = clamp(s.pan + fill - (p.drainClog < 50 ? dt / 600 : 0), 0, 1);
  return m;
}
