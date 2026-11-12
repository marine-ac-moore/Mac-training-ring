/** Training rig — shared types for the unit catalog and the simulators. */

export type SystemKind = "sc" | "dx" | "chiller" | "cwah";

export type RefKey = "22" | "410A" | "454B" | "32" | "134a" | "407C";

export type Metering = "captube" | "txv" | "eev" | "cpv";

export type CompressorType = "rotary" | "scroll" | "reciprocating" | "variable" | "dc";

export interface VoltageSpec {
  /** Nameplate volts: 115, 230, 240, 208, 460, or 12 / 24 for DC */
  v: number;
  hz: 50 | 60 | 0;
  phase: 1 | 3;
  /** Full-load amps, cool */
  fla: number;
  /** Full-load amps, heat (reverse cycle) */
  flaHeat?: number;
  /** Blower amps when listed separately */
  blower?: number;
  /** Locked-rotor amps */
  lra?: number;
  /** Max circuit breaker (A) */
  breaker: number;
}

export type VisualLayout =
  | "sc-turbo"
  | "sc-compact"
  | "sc-dc"
  | "dx-split"
  | "chiller"
  | "cwah";

export interface VisualFlags {
  layout: VisualLayout;
  /** DC high-static blower (GVTX) vs standard AC rotatable blower */
  dcBlower?: boolean;
  /** Electrical box can be remote mounted */
  eboxRemote?: boolean;
  soundCover?: boolean;
  titanium?: boolean;
  /** Composite (plastic) pan vs stainless */
  compositePan?: boolean;
  /** Multiple staged modules (chillers) */
  stages?: number;
  /** Dual blower (ABL) */
  dualBlower?: boolean;
  /** Electric heat option on air handler */
  electricHeat?: boolean;
}

export interface UnitModel {
  id: string;
  kind: SystemKind;
  brand: string;
  /** Product family, e.g. "Turbo (DTU)" */
  family: string;
  /** Specific model label shown in the picker */
  model: string;
  btu: number;
  voltages: VoltageSpec[];
  refrigerant: RefKey;
  metering: Metering;
  compressor: CompressorType;
  /** Control systems typically fitted */
  controls: string[];
  /** Seawater flow (gpm) where known or typical */
  pumpGpm?: number;
  /** Chilled-water loop flow (gpm) — chillers / air handlers */
  loopGpm?: number;
  /** Short facts a tech should know about this unit */
  notes: string[];
  /** Manual or spec sheet the numbers came from */
  source: string;
  /** true when the amps / LRA came straight from a factory document */
  verified: boolean;
  visual: VisualFlags;
  /** Dimensions text, e.g. "12.2 × 20.4 × 12.4 in" */
  dims?: string;
  /** Product photo under /public/training (from the factory spec sheet or catalog) */
  photo?: { src: string; credit: string; small?: boolean };
}

export interface Brand {
  id: string;
  name: string;
  blurb: string;
}

export interface SystemType {
  kind: SystemKind;
  name: string;
  short: string;
  blurb: string;
}
