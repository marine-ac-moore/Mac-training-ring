/**
 * Turns a catalog unit + chosen voltage into the numbers the two simulators
 * need. Capacitor size and winding resistance are not on spec sheets, so they
 * are typical values scaled from the unit's running amps.
 */
import type { Metering, SystemKind, UnitModel, VoltageSpec } from "./types";

export interface ElecSpec {
  /** Nameplate volts */
  nom: number;
  /** Dock / source volts at 100 % */
  src: number;
  RLA: number;
  LRA: number;
  /** Blower amps */
  FLA: number;
  /** Seawater pump amps */
  PA: number;
  /** Breaker (A) */
  BRK: number;
  /** Run capacitor µF (typical) */
  cap: number;
  /** C–R winding ohms */
  cr: number;
  /** C–S winding ohms */
  cs: number;
  /** true when the unit has an inverter / DC drive and no run capacitor */
  inverter: boolean;
  phase: 1 | 3;
}

export interface RefSpec {
  kind: SystemKind;
  metering: Metering;
  RLA: number;
  pumpGpm: number;
  variable: boolean;
}

const SOURCE_VOLTS: Record<number, number> = { 115: 120, 230: 240, 240: 240, 220: 230, 208: 208, 380: 400, 460: 480, 12: 12.8, 24: 25.6 };

const round5 = (v: number): number => Math.max(5, Math.round(v / 5) * 5);

function typicalCap(v: VoltageSpec, btu: number): number {
  if (v.v <= 24) return 0;
  const base = v.v < 200 ? 20 + (btu / 1000) * 1.9 : 15 + (btu / 1000) * 1.6;
  return round5(Math.min(base, 80));
}

function pumpAmps(kind: SystemKind, v: VoltageSpec): number {
  if (kind === "cwah" || v.v <= 24) return 0;
  const base = kind === "chiller" ? 2.2 : 1.6;
  return v.v < 200 ? base : base / 2;
}

export function elecSpec(unit: UnitModel, v: VoltageSpec): ElecSpec {
  const inverter = unit.compressor === "variable" || unit.compressor === "dc";
  const lra = v.lra ?? (inverter ? v.fla * 1.2 : v.fla * 5.5);
  const scale = 7.4 / Math.max(v.fla, 0.5);
  const base = v.v < 200 ? { cr: 0.42, cs: 1.15 } : { cr: 1.4, cs: 2.7 };
  return {
    nom: v.v,
    src: SOURCE_VOLTS[v.v] ?? v.v,
    RLA: v.fla,
    LRA: Math.round(lra * 10) / 10,
    FLA: v.blower ?? Math.max(0.3, v.fla * 0.12),
    PA: pumpAmps(unit.kind, v),
    BRK: v.breaker,
    cap: inverter ? 0 : typicalCap(v, unit.btu),
    cr: Math.round(base.cr * scale * 100) / 100,
    cs: Math.round(base.cs * scale * 100) / 100,
    inverter,
    phase: v.phase,
  };
}

export function refSpec(unit: UnitModel, v: VoltageSpec): RefSpec {
  return {
    kind: unit.kind,
    metering: unit.metering,
    RLA: v.fla,
    pumpGpm: unit.pumpGpm ?? unit.loopGpm ?? 4.5,
    variable: unit.compressor === "variable",
  };
}

export function voltageLabel(v: VoltageSpec): string {
  if (v.hz === 0) return `${v.v} V DC`;
  return `${v.v} V ${v.hz} Hz ${v.phase}Ø`;
}
