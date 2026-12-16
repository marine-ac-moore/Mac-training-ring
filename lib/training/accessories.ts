/**
 * Pumps, soft starters and the R-454B service rules, from the Dometic manuals
 * and leaflets pulled off dometic.com in Dec 2026 (NAS: Manuals/Dometic website
 * Dec 2026) plus the field notices already in the library.
 */
import type { VoltageSpec } from "./types";

export interface PumpModel {
  id: string;
  family: "MagDrive PM" | "PML / PMA";
  model: string;
  hp?: number;
  phase: 1 | 3;
  volts: string;
  /** Running amps at 60 Hz (single value or dual-voltage pair as text) */
  amps: string;
  /** Peak flow / head from the curve or listing */
  flow: string;
  inlet?: string;
  outlet?: string;
  impeller?: string;
  wearKit?: string;
  wetEnd?: string;
  part: string;
  note?: string;
}

export const PUMPS: readonly PumpModel[] = [
  { id: "p030-115", family: "MagDrive PM", model: "P030M 1/4 hp", hp: 0.25, phase: 1, volts: "115 / 110", amps: "2.5 (3.3 at 50 Hz)", flow: "to ~30 gpm, 30 ft head (3 in impeller)", inlet: "1 in FNPT", outlet: "3/4 in MNPT", impeller: "2.5 in (3 in option)", wearKit: "4471004032", wetEnd: "4471004037", part: "9610002000", note: "FN 2026-01-15: P030 changed to P031." },
  { id: "p030-230", family: "MagDrive PM", model: "P030M 1/4 hp", hp: 0.25, phase: 1, volts: "230 / 220", amps: "1.5 (1.9)", flow: "to ~30 gpm, 30 ft head", inlet: "1 in FNPT", outlet: "3/4 in MNPT", impeller: "2.5 in", wearKit: "4471004032", wetEnd: "4471004037", part: "9610001803" },
  { id: "p030-50", family: "MagDrive PM", model: "P030M 1/2 hp", hp: 0.5, phase: 1, volts: "115 / 230", amps: "4.2 / 2.2", flow: "to ~35 gpm, 32 ft head (3 in impeller)", inlet: "1 in FNPT", outlet: "3/4 in MNPT", impeller: "3.0 in", wearKit: "4471004032", wetEnd: "4471004038", part: "9610001976 (115) · 9610001977 (230) · 9610001980 (3Ø 230/460, 1.6/0.8 A)" },
  { id: "p045", family: "MagDrive PM", model: "P045M 1/2 hp", hp: 0.5, phase: 1, volts: "115 / 230", amps: "4.6 / 2.2", flow: "to ~45 gpm, 45 ft head", inlet: "1 in FNPT", outlet: "1 in MNPT", impeller: "3.62 in", wearKit: "4471004034", wetEnd: "4471004039", part: "9610001978 (115) · 9610001979 (230)" },
  { id: "p062", family: "MagDrive PM", model: "P062M 1/2 hp", hp: 0.5, phase: 1, volts: "115 / 230 (3Ø 230/460)", amps: "4.6 / 2.2 (1.6/0.8)", flow: "to ~60 gpm, 35 ft head", inlet: "1 in FNPT", outlet: "1 in MNPT", impeller: "3.38–3.5 in", wearKit: "4471004034", wetEnd: "4471004040", part: "9610001981 · 9610001982 · 9610001983 (3Ø)" },
  { id: "p075", family: "MagDrive PM", model: "P075M 1/2 hp", hp: 0.5, phase: 1, volts: "115 / 230 (3Ø 230/460)", amps: "4.6 / 2.2 (1.6/0.8)", flow: "to ~90 gpm, 38 ft head", inlet: "1-1/2 in FNPT", outlet: "1 in MNPT", impeller: "3.30–3.38 in", wearKit: "4471004034", wetEnd: "4471004041", part: "9610001984 · 9610001985 · 9610001986 (3Ø)" },
  { id: "p100-1", family: "MagDrive PM", model: "P100M 1 hp", hp: 1, phase: 1, volts: "115/230 dual", amps: "8.5 / 4.3", flow: "to ~100 gpm, 55 ft head (3.75 in)", inlet: "1-1/2 in FNPT", outlet: "1-1/2 in MNPT", impeller: "3.75 in", wearKit: "4471004034", wetEnd: "4471004043", part: "9610001987 · 9610001988 (3Ø 2.7/1.4 A)" },
  { id: "p100-15", family: "MagDrive PM", model: "P100M 1-1/2 hp", hp: 1.5, phase: 1, volts: "115/230 dual", amps: "12.5 / 6.3", flow: "to ~120 gpm, 65 ft head (4 in)", inlet: "1-1/2 in FNPT", outlet: "1-1/2 in MNPT", impeller: "4.00 in", wearKit: "4471004034", wetEnd: "4471004044", part: "9610001989 · 9610001990 (3Ø 4.0/2.0 A)" },
  { id: "p137-15", family: "MagDrive PM", model: "P137M 1-1/2 hp", hp: 1.5, phase: 1, volts: "115/230 dual", amps: "12.5 / 6.3", flow: "to ~120 gpm, 65 ft head (4.38 in)", inlet: "2 in FNPT", outlet: "1-1/2 in MNPT", impeller: "4.38 in", wearKit: "4471004035", wetEnd: "4471004045", part: "9610001991 · 9610001992 (3Ø)" },
  { id: "p137-2", family: "MagDrive PM", model: "P137M 2 hp", hp: 2, phase: 1, volts: "115/230 dual", amps: "16.5 / 8.3", flow: "to ~140 gpm, 75 ft head (4.63 in)", inlet: "2 in FNPT", outlet: "1-1/2 in MNPT", impeller: "4.63 in", wearKit: "4471004035", wetEnd: "4471004046", part: "9610001993 · 9610001994 (3Ø 5.3/2.7 A)" },
  { id: "p137-3", family: "MagDrive PM", model: "P137M 3 hp (3Ø)", hp: 3, phase: 3, volts: "380 / 230-460", amps: "7.2/3.6 (4.5 at 50 Hz)", flow: "to ~160 gpm, 95 ft head (4.88 in)", inlet: "2 in FNPT", outlet: "1-1/2 in MNPT", impeller: "4.88 in", wearKit: "4471004035", wetEnd: "4471004047", part: "9610001996" },
  { id: "p150", family: "MagDrive PM", model: "P150M 5 hp (3Ø)", hp: 5, phase: 3, volts: "230/460 (380 at 50 Hz)", amps: "12.2/6.1 (7.5)", flow: "to ~160 gpm, 120–135 ft head", inlet: "2 in FNPT", outlet: "1-1/2 in MNPT", impeller: "5.25 / 5.75 in", wearKit: "4471004035", wetEnd: "4471004048 / 4471004049", part: "9610001997 · 9610001998" },
  { id: "p200", family: "MagDrive PM", model: "P200M 7.5 hp (3Ø)", hp: 7.5, phase: 3, volts: "230/460 (380)", amps: "17.8/8.9 (11)", flow: "to ~250 gpm, 150 ft head", inlet: "2 in FNPT", outlet: "2 in MNPT", impeller: "6 in", wearKit: "4471004036", wetEnd: "4471004050", part: "9610001999", note: "No clamp ring, no foot: bolts to the deck plate." },
  { id: "pml250", family: "PML / PMA", model: "PML250", phase: 1, volts: "115", amps: "—", flow: "3 gpm, 7 ft head", part: "9108549746 (PML250C 230 V: 9108549752)", wetEnd: "334005 (PML250 / P400)", note: "Small-unit pump: one 6–8K self-contained." },
  { id: "pml500", family: "PML / PMA", model: "PML500", phase: 1, volts: "115", amps: "—", flow: "6 gpm, 14 ft head", part: "9108549747 (PML500C 230 V: 9108549754)", wetEnd: "330123 (PML500 new) · kit 4453001431", note: "The classic single-unit pump for 10–16K. Mount kit 725115001 fits PMA500 / PMA1000." },
  { id: "pml1000c", family: "PML / PMA", model: "PML1000C", phase: 1, volts: "230", amps: "—", flow: "14.5 gpm", part: "9108690330", wetEnd: "334007 (PMA1000)", note: "Two or three units on one pump relay." },
  { id: "p800", family: "PML / PMA", model: "DX P800 / PMA1000", phase: 1, volts: "115", amps: "—", flow: "14.5 gpm", part: "9108690301", note: "Chilled-water pump package PMA1000C (9108551054) adds the drain pan, fill assembly with regulator, expansion tank and gauge." },
];

export const PUMP_RULES: readonly string[] = [
  "Not self-priming: pump below the waterline, strainer below the pump, outlet above the inlet, head rotated so the discharge points the way the water goes. Never vertical with the motor under the pump.",
  "Hose runs uphill from scoop to strainer to pump to unit, no loops or high spots; every 90° elbow is worth 2.5 ft of hose and an elbow on the pump outlet is worth 20 ft. Double-clamp everything.",
  "Prime it, open both valves, then start it. Throttle on the discharge valve only, never the suction. A pump running backwards pumps, but at a fraction of the flow and pressure: watch the fan for 1–2 s against the arrow.",
  "Mag-drive = no shaft seal; the carbon bushing takes the run-dry abuse but not forever. Bushing wear limits: 0.42 in ID (P030–P100), 0.52 in (P137 / P150), 0.78 in (P200). Keep magnets away from metal chips and credit cards.",
  "Inspect impeller and wear parts every 6 months or 2,000 h on clean seawater; sooner on muddy water. A wear kit or a whole wet end are sold separately; the wet end swaps onto the motor in minutes.",
  "Sizing for chillers: 3–4 gpm per ton seawater (never below 2.5), 3 gpm/ton loop. Give it 24 in of NPSH margin: filters, strainers and fittings on the suction side all eat it.",
  "Pump problems that are not the pump: closed valve, air leak on the suction side, clogged strainer or impeller vane, low generator voltage, cavitation from a starved inlet, motor wired for the wrong voltage.",
  "One unit = pump wired to the unit's terminal strip, no separate breaker. Two or more units on one pump = pump relay panel with its own breaker, 20 A max (self-contained IOM).",
  "Shop field notices on the NAS: 001-2022 large mag-drive motor, 2022-08-04 pump wiring, FTK 2018-03-22 Dometic-branded bronze pumps, 328-D15 Scot pump fittings, 2026-01-15 P030 to P031.",
];

export interface SoftStart {
  id: string;
  model: string;
  volts: string;
  btu: string;
  lraMin: number;
  lraMax: number;
  maxFla: number;
  v: 115 | 230;
  part: string;
  legacy: string;
}

export const SOFT_STARTS: readonly SoftStart[] = [
  { id: "ss-115-9", model: "SmartStart III IP65 1161 9 A", volts: "115 V 60 Hz", btu: "6,000–10,000", lraMin: 30, lraMax: 45, maxFla: 9, v: 115, part: "9610002998", legacy: "298002120" },
  { id: "ss-115-16", model: "SmartStart III IP65 1161 16 A", volts: "115 V 60 Hz", btu: "10,000–18,000", lraMin: 45, lraMax: 70, maxFla: 16, v: 115, part: "9610002999", legacy: "298002121" },
  { id: "ss-230-16", model: "SmartStart III IP65 2371 16 A", volts: "208–240 V 50/60 Hz", btu: "12,000–30,000", lraMin: 30, lraMax: 85, maxFla: 16, v: 230, part: "9610003000", legacy: "298002122" },
  { id: "ss-230-32", model: "SmartStart III IP65 2361 32 A", volts: "208–240 V 50/60 Hz", btu: "36,000–60,000", lraMin: 85, lraMax: 175, maxFla: 32, v: 230, part: "9610003001", legacy: "298002123" },
];

export const SOFT_START_RULES: readonly string[] = [
  "Pick by voltage first, then by the compressor's locked-rotor amps on the plate, then confirm the running FLA is under the unit's max. BTU bands are only a guide; LRA is the spec.",
  "IP65 is the version to use unless it lives inside a water-resistant electrical box. FN 336-E18: water into a SmartStart is a fire hazard, not just a nuisance fault.",
  "2.17 × 6.30 × 3.12 in, so it fits in the Turbo electric box; FTK 2010-06 has the mounting tray. 'SS' in a GTX / GT model number means one is already in the box.",
  "It sits between the board's compressor output and the compressor: a dead SmartStart looks like an open relay (board calls, nothing at the compressor). An overcurrent fault on it after a blown run cap is the cap, not the starter.",
  "It cannot fix a cap, a tired compressor or a long run of 12 AWG. If the unit still browns the boat out with a SmartStart, measure the voltage at the unit under start.",
  "Field notices on file: 300-F10 (STQ / SQUF / SQL addendum), 309-A11 (Cruisair remote condensers), FTK 2016-12-15 (SmartStart changes). Micro Air EasyStart is the common aftermarket equivalent.",
];

/** Which SmartStart III fits this unit at this voltage, by LRA. */
export function softStartFor(v: VoltageSpec): { pick: SoftStart | null; why: string } {
  if (v.hz === 0 || v.phase === 3 || !v.lra) return { pick: null, why: v.phase === 3 ? "Three-phase: no SmartStart III; use a VFD or the unit's contactor." : v.hz === 0 ? "DC unit: no soft starter, the drive ramps the compressor itself." : "No locked-rotor amps on this unit's sheet (variable-speed units ramp on their own)." };
  const fam = v.v < 200 ? 115 : 230;
  const fits = SOFT_STARTS.filter((s) => s.v === fam && v.lra! >= s.lraMin && v.lra! <= s.lraMax && v.fla <= s.maxFla);
  if (fits.length) return { pick: fits[0], why: `LRA ${v.lra} A sits in the ${fits[0].lraMin}–${fits[0].lraMax} A band and FLA ${v.fla} A is under the ${fits[0].maxFla} A limit.` };
  const near = SOFT_STARTS.filter((s) => s.v === fam);
  return { pick: null, why: `LRA ${v.lra} A / FLA ${v.fla} A is outside the ${fam} V bands (${near.map((s) => `${s.lraMin}–${s.lraMax} A`).join(", ")}). Check the plate; a small rotary below 30 A LRA does not need one.` };
}

export const R454B_RULES: readonly string[] = [
  "R-454B is A2L: low toxicity, mildly flammable, GWP 466 against 2,088 for R-410A. Pressures run a little under R-410A on the same PT chart page; small glide, charge as liquid.",
  "Dometic G-series (GT, GTX, GVTX, TX) are built for it. It is NOT a drop-in: an R-410A unit stays R-410A. Mixing or topping an R-410A system with R-454B is a system replacement, not a repair.",
  "Leak search with an electronic detector rated and calibrated for A2L in a refrigerant-free area; never a halide torch or any flame. Recovery machine, tank and hoses must be A2L-rated. No brazing on a charged circuit, no ignition sources in the space.",
  "Only parts the factory specifies may replace anything that can arc or spark (contactor, relay, SmartStart, blower). With flammable refrigerant, supply and return must be ducted straight to the cabin: no false-ceiling plenums as return air.",
  "The unit itself is not ignition-protected: not in the engine room, bilge, or a locker with fuel fittings or LPG. Drain can't end within 3 ft of an exhaust outlet or in an engine space unless it goes to a sealed sump.",
  "Data plate is the only source of truth for refrigerant type and charge (and the GWP line). Write what you add on the unit label. EPA still allows R-410A in marine; Dometic moved early, so both will be on the dock for years.",
  "On a GTX the pressure switches and the TXV-free cap-tube circuit behave like the R-410A Turbo: charge by weight from the plate, not by superheat.",
];

export const EDC_NOTES: readonly string[] = [
  "Dometic's 'EDC System' listing is the engine-driven system, not a self-contained control: a compressor on the engine gives cooling while the engine runs, and the evaporator uses the engine's hot water for heat. Dealer-network item.",
  "Its 'EDC Mechanical Display, Cool only' is a 24 V DC one-knob mechanical control panel (MCP 1-KNOB 24V EDS COOL, legacy 222000642) and the matching pump relay is 24 V DC, 30 A max (PUMP RELAY EDS 24VDC, legacy 224110109).",
  "Nothing on dometic.com documents it beyond the listing: no manual was available to pull. Treat it like any mechanical control: knob = thermostat, no fault codes, meter the 24 V circuit.",
  "Rotary-knob (electromechanical) controls still exist on older Cruisair STH / RM units: no display, no lockouts, the compressor relay follows the thermostat contacts.",
];
