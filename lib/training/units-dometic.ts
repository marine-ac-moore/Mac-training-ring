/**
 * Dometic Marine units added Dec 2026 from the manuals and leaflets pulled off
 * dometic.com (NAS: Manuals/Dometic website Dec 2026). `verified: true` only
 * where the amps come straight from the factory table named in `source`.
 */
import type { UnitModel, VoltageSpec } from "./types";

const V = (v: number, hz: 50 | 60, fla: number, flaHeat: number, blower: number, lra: number, breaker: number, phase: 1 | 3 = 1): VoltageSpec => ({
  v, hz, phase, fla, flaHeat, blower, lra, breaker,
});
/** Blower-only load (evaporators, air handlers): no LRA, fla = blower amps. */
const B = (v: number, hz: 50 | 60, amps: number, breaker: number, heatAmps?: number): VoltageSpec => ({
  v, hz, phase: 1, fla: amps, flaHeat: heatAmps ?? amps, blower: amps, breaker,
});

const GTX_CONTROLS = ["DGLC board", "VMD 2.6 / VMD 2.5", "Elite", "Smart Touch", "Passport I/O"];
const GTX_NOTES = [
  "R-454B (A2L): A2L-rated recovery machine and tank, electronic leak detector calibrated for A2L, no halide torch, no ignition sources in the space. The data plate is the only place the refrigerant type is confirmed.",
  "Titanium seawater condenser coil, composite drain pan with three drains and vibration isolators, blower rotates 270° on one band-clamp screw. Electric box remote-mounts up to 34 in from the compressor (2.7 × 6.5 × 8.8 in).",
  "Dual frequency: 115 V units run 100–120 V 50/60 Hz, 230 V units run 200–240 V 50/60 Hz. 'SS' in the model number = SmartStart III fitted at the factory (GTX6-1171-454 SS 4MR DGLC).",
  "DGLC control board: 8-pin Marine Air displays or the VMD on the CAN jack. Cool-mode seawater limits 40–80 °F, 4.2–6 psi; outside that it runs at reduced capacity.",
];

function gtx(size: 6 | 8 | 10 | 12 | 16, v: VoltageSpec[], dims: string, duct: number, extra: string[] = []): UnitModel {
  return {
    id: `dometic-gtx${size}`,
    kind: "sc",
    brand: "Dometic",
    family: "Turbo GTX titanium (R-454B)",
    model: `GTX${size}`,
    btu: size * 1000,
    voltages: v,
    refrigerant: "454B",
    metering: "captube",
    compressor: "rotary",
    controls: GTX_CONTROLS,
    pumpGpm: size <= 8 ? 3 : size <= 12 ? 4.5 : 5,
    notes: [...GTX_NOTES, `Minimum ${duct} in duct. Leaflet weight ${size <= 8 ? "38–41" : size <= 12 ? "43–53" : "57–58"} lb.`, ...extra],
    source: "Dometic GTX leaflet (specifications table) + self-contained IOM 4445103976 INT24 2025-05",
    verified: true,
    visual: { layout: "sc-turbo", eboxRemote: true, titanium: true, compositePan: true },
    dims,
    photo: { src: "/training/gtx.jpg", credit: "Dometic GTX leaflet" },
  };
}

function gt(size: 6 | 10 | 16, v: VoltageSpec[], dims: string, duct: number): UnitModel {
  return {
    id: `dometic-gt${size}`,
    kind: "sc",
    brand: "Dometic",
    family: "GT series (R-454B, value line)",
    model: `GT${size}`,
    btu: size * 1000,
    voltages: v,
    refrigerant: "454B",
    metering: "captube",
    compressor: "rotary",
    controls: ["DGLC board", "PPIO display (packaged with the unit)", "VMD 2.6", "Elite"],
    pumpGpm: size <= 6 ? 3 : size <= 10 ? 4 : 5,
    notes: [
      "Value-positioned drop-in replacement with the Turbo pan and a digital display in the box. Same R-454B rules as the GTX: A2L recovery gear, electronic leak detector, no open flame.",
      "Titanium condenser, composite drain pan, rotatable blower: GT blower rotates on a seven-screw plate (like ECD and MCS), not the GTX band clamp.",
      "Dual frequency: 115 V units 100–120 V 50/60 Hz, 230 V units 208–240 V 50/60 Hz. Model GT6-1171-454 4MR = 115 V / 60 Hz / 1 phase, R-454B, 4 in mount ring.",
      `Minimum ${duct} in duct. Electric box remote-mounts up to 34 in from the compressor.`,
    ],
    source: "Dometic GT Series leaflet (specifications table) + self-contained IOM 4445103976 INT24 2025-05 + parts guide model list",
    verified: true,
    visual: { layout: "sc-turbo", eboxRemote: true, titanium: true, compositePan: true },
    dims,
    photo: { src: "/training/gt.jpg", credit: "Dometic GT Series leaflet" },
  };
}

const evapNotes = [
  "Evaporator only: the amps here are the blower. Compressor, pump and charge belong to the mating Emerald / DEGX / DEUX condensing unit.",
  "TXV at the coil holds 10–25 °F superheat, so you cannot charge by superheat. Charge the split by the table (factory charge covers 15 ft of lineset) or by subcooling: 1–4 °F at the condensing-unit base valve, 5–10 °F just ahead of the evaporator TXV.",
  "Charge adds per foot over 15 ft: 6–12K lines 0.2 oz/ft (1/4 liquid, 3/8 suction), 16K 0.3 oz/ft (1/4 × 1/2), 24K 0.6 oz/ft (3/8 × 5/8), 30–48K 0.7 oz/ft (3/8 × 3/4). Flares single-thickness, suction line insulated with a vapor barrier.",
  "Quick-disconnect evaporators ship with a 1 oz holding charge (about 75 psig). Reused linesets get flushed of old mineral oil first.",
];

function evap(id: string, family: string, model: string, btu: number, v: VoltageSpec[], notes: string[], source: string, verified: boolean, dims?: string, photo?: UnitModel["photo"]): UnitModel {
  return {
    id, kind: "dx", brand: "Dometic", family, model, btu, voltages: v,
    refrigerant: "410A", metering: "txv", compressor: "rotary",
    controls: ["Elite", "Smart Touch", "VMD 2.6 (DGLC condensers)", "SMX II / Passport I/O"],
    pumpGpm: btu <= 12000 ? 4.5 : btu <= 24000 ? 6 : 9,
    notes: [...notes, ...evapNotes],
    source, verified,
    visual: { layout: "dx-split" },
    dims, photo,
  };
}

function cwah(id: string, family: string, model: string, btu: number, v: VoltageSpec[], loopGpm: number, notes: string[], source: string, verified: boolean, dims?: string, photo?: UnitModel["photo"], flags: Partial<UnitModel["visual"]> = {}): UnitModel {
  const fanCoil = family.startsWith("Fan Coil");
  return {
    id, kind: "cwah", brand: "Dometic", family, model, btu, voltages: v,
    refrigerant: "410A", metering: "captube", compressor: "rotary",
    controls: fanCoil ? ["2- or 3-speed selector switch", "10-speed display", "IDEA-type fan-coil board"] : ["Elite (AH chilled water)", "Smart Touch", "VMD 2.6 (DGLC)", "Passport I/O"],
    loopGpm,
    notes,
    source, verified,
    visual: { layout: "cwah", electricHeat: true, ...flags },
    dims, photo,
  };
}

const CW_RULES = [
  "Chiller loop flow at least 3 gpm per ton for the chiller and 3 gpm/ton of air handler, whichever is larger; seawater 3–4 gpm/ton (below 2.5 gpm/ton the head pressure climbs). Measure it at commissioning.",
  "Antifreeze is mandatory in every chiller loop: freeze point no higher than 20 °F, propylene glycol only, max 30 % with PVC and 25 % with CPVC, checked with a refractometer.",
];

function chillerNotes(extra: string[]): string[] {
  return [...extra, ...CW_RULES];
}

export const DOMETIC_2026_UNITS: readonly UnitModel[] = [
  /* ---------------- self-contained: GTX / GT / DLU ---------------- */
  gtx(6, [V(115, 60, 4.4, 5.8, 0.8, 25.5, 18), V(230, 60, 2.0, 2.6, 0.4, 10.0, 9), V(230, 50, 1.9, 2.4, 0.4, 10.9, 8)], "11.4 H × 17.8 W × 10.7 D in", 4),
  gtx(8, [V(115, 60, 5.5, 6.9, 1.3, 28, 21), V(230, 60, 2.9, 3.7, 0.7, 15.0, 12), V(230, 50, 3.2, 3.8, 0.8, 16.8, 12)], "11.6 H × 17.8 W × 10.7 D in", 5),
  gtx(10, [V(115, 60, 6.3, 8.1, 1.1, 41.5, 29), V(230, 60, 3.2, 4.1, 0.66, 21.0, 15), V(230, 50, 3.1, 3.9, 0.5, 24.4, 15)], "12.2 H × 20.4 W × 12.4 D in", 6),
  gtx(12, [V(115, 60, 7.7, 10.2, 1.1, 50.5, 35), V(230, 60, 3.8, 5.0, 0.6, 26.7, 19), V(230, 50, 4.4, 5.2, 0.5, 28.4, 18)], "12.2 H × 20.4 W × 12.4 D in", 6),
  gtx(16, [V(115, 60, 10.3, 13.4, 1.6, 61.0, 44), V(230, 60, 5.5, 7.0, 0.8, 26.9, 23), V(230, 50, 4.7, 7.0, 0.6, 29.4, 21)], "13.3 H × 21.5 W × 13.3 D in", 7, [
    "16K on 115 V: 61 A locked rotor and a 44 A max breaker. On a tired pedestal this is the unit that gets the SmartStart III 16 A (LRA 45–70) model.",
  ]),
  gt(6, [V(115, 60, 4.4, 5.8, 0.8, 25.5, 15)], "11.4 H × 17.8 W × 10.7 D in", 4),
  gt(10, [V(115, 60, 7.1, 9.0, 1.1, 41.5, 25)], "12.2 H × 20.4 W × 12.4 D in", 6),
  gt(16, [V(115, 60, 9.9, 12.8, 1.6, 61.0, 40), V(230, 60, 5.5, 6.8, 0.8, 30.3, 20)], "13.3 H × 21.5 W × 13.3 D in", 7),
  {
    id: "dometic-dlu16",
    kind: "sc",
    brand: "Dometic",
    family: "Low Profile (DLU) horizontal compressor",
    model: "DLU16",
    btu: 16000,
    voltages: [V(115, 60, 12.8, 15.5, 1.5, 63, 40), V(230, 60, 4.7, 6.2, 0.62, 29, 20), { v: 240, hz: 50, phase: 1, fla: 4.42, flaHeat: 5.82, blower: 0.62, lra: 26, breaker: 15 }],
    refrigerant: "410A",
    metering: "captube",
    compressor: "rotary",
    controls: ["Elite", "Smart Touch", "Passport I/O", "DGLC / VMD on current units"],
    pumpGpm: 5,
    notes: [
      "Only 8 in high: horizontal compressor and two tangential blowers, built for flybridge consoles, cockpits and under-seat lockers. 30.25 in wide, 14 in deep, 70 lb.",
      "Two 5 in duct outlets that can feed different spaces. 304 stainless drain pan and drains, oversized four-row evaporator coil for low fan speed.",
      "Electric box remote-mounts up to 5 ft. 5 ft air sensor standard. 60 Hz units must not run on 50 Hz (and vice versa) unless the plate says so.",
      "Model code: DLU16-1161-410A = 115 V/60 Hz, -2361 = 230 V/60 Hz, -2251 = 220–240 V/50 Hz.",
    ],
    source: "Dometic Low-Profile self-contained leaflet (specifications table)",
    verified: true,
    visual: { layout: "sc-compact", dualBlower: true, eboxRemote: true },
    dims: "8 H × 30.25 W × 14 D in",
    photo: { src: "/training/dlu.jpg", credit: "Dometic Low-Profile leaflet" },
  },

  /* ---------------- DX evaporators ---------------- */
  evap("dometic-ebe16", "EBE compact evaporator", "EBE16 / EBHE16 (with electric heat)", 16000, [B(230, 60, 1.1, 5), B(115, 60, 2.2, 5)], [
    "Compact square evaporator for Emerald R-410A condensers, 6K–36K. EBHE = electric heat strip added. Blower rotates on a band clamp; EBE18 draws about 1.15 A at 230 V (lit book).",
    "Amps shown are typical for the 16K blower; the condenser's plate and the split IOM carry the circuit numbers.",
  ], "Dometic MVAC split IOM 4445104464 INT24 2024-09 + Marine Air lit book LB02-2015", false, undefined, { src: "/training/ebe.jpg", credit: "Marine Air lit book 2015 (EBE)", small: true }),
  evap("dometic-eble16", "EBLE low-profile evaporator (dual blower)", "EBLE16-230V", 16000, [B(230, 60, 0.8, 5)], [
    "Low-profile dual-blower evaporator for under a seat, bunk or in an overhead. Sold as EBLE12-230V, EBLE16-230V, EBLE24-230V; EHBLE adds a return-air plenum.",
    "Anti-slosh, anti-fungal foam-lined drain pan, insulated sheet metal against sweating, vibration-isolated. Two blowers = two duct rings and two chances to short-circuit supply into return.",
    "Blower amps are typical; the plate on the unit is the authority.",
  ], "Dometic EBLE leaflet + dometic.com listing (EBLE12/16/24-230V) + split IOM 4445104464", false, undefined, { src: "/training/eble.jpg", credit: "Dometic EBLE leaflet" }),
  evap("dometic-edle16", "EDLE low-profile enclosed evaporator", "EDLE16-230V", 16000, [B(230, 60, 0.62, 5)], [
    "The Low-Profile unit's evaporator side on its own: 7.5 in coil height, two tangential blowers, 230 V 50/60 Hz, 0.62 A, 5 A breaker max, 19 lb. Pairs with Emerald R-410A condensers; Dometic also lists it for R-22 / R-417A condensers.",
    "Same 8 in height class as the DLU16, so it goes where nothing else fits: flybridge dash, cockpit console.",
  ], "dometic.com EDLE16-230V product data + Low-Profile leaflet", true, "7.5 H (coil) × 22.2 W × 11.2 D in", { src: "/training/dlu.jpg", credit: "Dometic Low-Profile leaflet (DLU / EDLE)" }),
  ...([
    ["TVE8", 8000, 1.56, 0.83, 5, "11.4 H × 12.3 W × 9.4 D in · 12–12.25 lb", "5 in duct, 80 in² return, 48 in² supply"],
    ["TVE12", 12000, 1.14, 0.61, 6, "12.6 H × 14.3 W × 10.4 D in · 17.5 lb", "6 in duct, 130 in² return, 70 in² supply"],
    ["TVE16", 16000, 1.61, 0.78, 7, "13.6 H × 14.3 W × 11.6 D in · 20.5–21 lb", "7 in duct, 160 in² return, 81 in² supply"],
  ] as const).map(([model, btu, a115, a230, duct, dims, grille]): UnitModel => evap(`dometic-${model.toLowerCase()}`, "TVE Emerald TurboVap evaporator", `${model} (115 V or 230 V)`, btu, [B(115, 60, a115, 5), B(230, 60, a230, 5)], [
    `Square-chassis TurboVap for Emerald R-410A condensers; the range is TVE4, 6, 8, 10, 12 and 16 (4,000–16,000 BTU/h), each in 115 V or 230 V. ${grille}. Minimum ${duct} in duct.`,
    "Composite 'positive-flow' drain pan with anti-slosh channels, vibration-isolation mounts, blower rotates 270° on one screw. Model code adds -115V or -230V; the ring size is in the item description (TVE12 410A 115V 6MR = 6 in ring).",
    "Quick-start sheet L-2699: grommet into the mounting leg, rotate the blower on its hose clamp, hose barb in the aft-facing drain (3 wraps of tape, 1 turn past finger tight), plug the other drain. Wiring: orange L1, white L2/N, green ground.",
    "Smaller sizes from the same sheet: TVE4 and TVE6 0.82 A at 115 V / 0.41 A at 230 V (4 in duct), TVE10 1.14 / 0.61 A (6 in duct). All 5 A max breaker.",
  ], "Dometic Emerald TurboVap R-410A leaflet (technical data table) + L-2699 + split IOM 4445104464", true, dims, { src: "/training/tve.jpg", credit: "Dometic Emerald TurboVap leaflet" })),

  /* ---------------- Emerald Titanium DEGX / DEUX condensing units ---------------- */
  ...([
    ["DEGX12", 12000, [V(115, 60, 6.6, 9.1, 0, 50.5, 30), V(230, 60, 3.2, 4.4, 0, 26.7, 15)], "13 H × 13.3 W × 13.3 D in (15.1 with e-box) · 47 lb", "1/4 in discharge, 3/8 in suction, 5/8 in seawater", 4.5],
    ["DEGX16", 16000, [V(115, 60, 8.7, 11.8, 0, 61, 40), V(230, 60, 4.7, 6.2, 0, 26.9, 20)], "14.1 H × 13.3 W × 13.3 D in (15.1 with e-box) · 49 lb", "1/4 in discharge, 1/2 in suction, 5/8 in seawater", 5],
    ["DEUX36", 36000, [V(230, 60, 8.9, 13.2, 0, 96.7, 50), { v: 240, hz: 50, phase: 1, fla: 9.9, flaHeat: 13, lra: 97, breaker: 60 }, V(230, 60, 6.3, 8.3, 0, 71, 35, 3), V(460, 60, 3.3, 4.2, 0, 45, 20, 3), V(380, 50, 3.3, 4.2, 0, 38, 15, 3)], "18 H × 16 W × 16 D in (18.8 with e-box) · 115 lb", "3/8 in discharge, 3/4 in suction, 3/4 in seawater", 9],
    ["DEUX72", 72000, [V(230, 60, 16.6, 24, 0, 145, 100), { v: 220, hz: 50, phase: 1, fla: 21.5, flaHeat: 29.1, lra: 130, breaker: 100 }, V(230, 60, 11.2, 14.8, 0, 120, 60, 3), V(380, 50, 7.1, 8.8, 0, 87, 40, 3), V(460, 60, 5.94, 7.4, 0, 70, 30, 3)], "20 H × 16 W × 16 D in (18.8 with e-box) · 183 lb", "3/8 in discharge, 3/4 in suction, 5/8 in seawater", 18],
  ] as const).map(([model, btu, volts, dims, conn, gpm]): UnitModel => ({
    id: `dometic-${model.toLowerCase()}`,
    kind: "dx",
    brand: "Dometic",
    family: "Emerald Titanium condensing unit (DEGX / DEUX)",
    model: `${model} condensing unit`,
    btu,
    voltages: volts.map((x) => ({ ...x })),
    refrigerant: "410A",
    metering: "txv",
    compressor: btu >= 24000 ? "scroll" : "rotary",
    controls: ["DGLC board", "VMD 2.6", "Elite", "Smart Touch", "Passport I/O"],
    pumpGpm: gpm,
    notes: [
      `Current Emerald: DEGX 6–16K is dual frequency (115 V units run 100–120 V 50/60 Hz, 230 V units 200–240 V 50/60 Hz); DEUX 24–72K is 50 OR 60 Hz per the plate, never both. ${conn}, cupronickel seawater tube.`,
      "Square chassis: reversing valve, pressure switches and service ports up top for access from any side; built-in liquid-line filter drier; electric box removes and mounts up to 5 ft away; composite drain pan with two large drains.",
      "Model code: DEG12-410 2371 = 230 V 50/60 Hz 1Ø; DEU24-410 2361 = 230 V 60 Hz 1Ø, -2251 = 220–240 V 50 Hz. Feeds one or two evaporators (TVE, EBE, EBLE, EDLE) whose total matches the condenser.",
      "TXV system: charge by the table (factory charge covers 15 ft of lineset: 6–10K 14 oz, 12–16K 17 oz, 24K 42 oz, 30K 46 oz, 36K 50 oz, 48K 64 oz) or by subcooling, 1–4 °F at the base valve. Never by superheat.",
      btu >= 24000 ? "Scroll compressor: three-phase rotation must be right (reversed = noisy, no pumping, high amps). Single-phase 72K pulls 24 A in heat on 230 V; check breaker and wire before condemning anything." : "Rotary compressor, same LRA class as the GTX of the same size, so the SmartStart III bands apply.",
    ],
    source: "Dometic Emerald Titanium leaflet 2023 (specifications table) + MVAC split IOM 4445104464 INT24 2024-09",
    verified: true,
    visual: { layout: "dx-split", titanium: true, eboxRemote: true, compositePan: true },
    dims,
    photo: { src: "/training/degx.jpg", credit: "Dometic Emerald Titanium leaflet 2023" },
  })),

  /* ---------------- chillers: MCGX / VARCX ---------------- */
  {
    id: "dometic-mcgx36",
    kind: "chiller",
    brand: "Dometic",
    family: "MCGX titanium modular chiller",
    model: "MCGX36 (3 ton)",
    btu: 36000,
    voltages: [V(230, 60, 12, 15.7, 0, 105, 70), { v: 240, hz: 50, phase: 1, fla: 12.3, flaHeat: 18, lra: 115, breaker: 75 }, V(230, 60, 8.3, 10.9, 0, 95, 50, 3), V(380, 50, 5.1, 6.6, 0, 50, 27, 3), V(460, 60, 3.9, 5, 0, 45, 23, 3)],
    refrigerant: "410A",
    metering: "txv",
    compressor: "scroll",
    controls: ["Basic Chiller Control (PLC, PGD1 display)", "DDC per module", "Smart Touch chiller control"],
    pumpGpm: 11,
    loopGpm: 11,
    notes: chillerNotes([
      "Titanium condenser coil, hermetically sealed and pre-charged with R-410A. Up to six modules stage together; rated to 140 °F ambient. Standard controls include chilled-water flow switch, HP and LP switches, high and low aquastats.",
      "1 in seawater inlet, 1 in chilled-water connections. 23.6 in high, 12.5 in wide, 30.8 in deep; electric box 11 × 9.8 × 3.7 in. MCGXLP is the low-profile cabinet of the same platform: use the plate for its numbers.",
      "Parts guide lists MCGX36 2361 SMART START: the soft starter is a factory option on these modules.",
    ]),
    source: "Dometic MCGX Titanium Chillers leaflet + chilled-water IOM 4445104447 MARINE24 2026-11",
    verified: true,
    visual: { layout: "chiller", titanium: true, stages: 1 },
    dims: "23.6 H × 12.5 W × 30.8 D in",
    photo: { src: "/training/mcgx.jpg", credit: "Dometic MCGX leaflet" },
  },
  {
    id: "dometic-mcgx72",
    kind: "chiller",
    brand: "Dometic",
    family: "MCGX titanium modular chiller",
    model: "MCGX72 (6 ton)",
    btu: 72000,
    voltages: [V(230, 60, 20.1, 29.3, 0, 145, 90), V(230, 60, 14.2, 17.9, 0, 160, 80, 3), V(380, 50, 10.1, 13.3, 0, 100, 42, 3), V(460, 60, 7.1, 8.9, 0, 87, 42, 3)],
    refrigerant: "410A",
    metering: "txv",
    compressor: "scroll",
    controls: ["Basic Chiller Control (PLC, PGD1 display)", "DDC per module", "Smart Touch chiller control"],
    pumpGpm: 18,
    loopGpm: 18,
    notes: chillerNotes([
      "Single-phase 72K pulls 29.3 A in heat on 230 V with a 90 A max breaker: a heat-mode trip on a marginal breaker is the install, not the compressor.",
      "Titanium condenser, 1 in seawater and 1 in chilled-water connections, 23.4 × 13.25 × 30.1 in. Scroll compressor: three-phase units must rotate the right way (noisy, no pumping, high amps when reversed).",
      "Basic Chiller Control alarms: CW flow (10 s, manual reset), HP limit, LP limit, high CW temp 125 °F (back on at 110), supply-water freeze 36 °F, low suction / high discharge warnings after 30 s.",
    ]),
    source: "Dometic MCGX Titanium Chillers leaflet + Basic Chiller Control IOM 4445104474 INT24 2024-10",
    verified: true,
    visual: { layout: "chiller", titanium: true, stages: 2 },
    dims: "23.4 H × 13.25 W × 30.1 D in",
    photo: { src: "/training/mcgx.jpg", credit: "Dometic MCGX leaflet" },
  },
  {
    id: "dometic-mcgx120",
    kind: "chiller",
    brand: "Dometic",
    family: "MCGX titanium modular chiller",
    model: "MCGX120 (10 ton, 3-phase)",
    btu: 120000,
    voltages: [V(230, 60, 25.3, 31.3, 0, 267, 103, 3), V(380, 50, 15.4, 19.2, 0, 147, 60, 3), V(460, 60, 12.3, 15.7, 0, 142, 50, 3)],
    refrigerant: "410A",
    metering: "txv",
    compressor: "scroll",
    controls: ["Basic Chiller Control (PLC, PGD1 display)", "DDC per module"],
    pumpGpm: 30,
    loopGpm: 30,
    notes: chillerNotes([
      "Three-phase only from 90K up. 1.5 in seawater and chilled-water connections, 33.6 in high, 17.4 in wide, 30.8 in deep; electric box 13.3 × 12 × 4.3 in.",
      "MCGX150 and MCGX180 run 2 in connections and no attached electric box (remote panel).",
    ]),
    source: "Dometic MCGX Titanium Chillers leaflet",
    verified: true,
    visual: { layout: "chiller", titanium: true, stages: 2 },
    dims: "33.6 H × 17.4 W × 30.8 D in",
    photo: { src: "/training/mcgx.jpg", credit: "Dometic MCGX leaflet" },
  },
  ...([
    ["VARCX60", 60000, [{ v: 230, hz: 60, phase: 1, fla: 24.6, flaHeat: 18.9, breaker: 45 }], "24 H × 13.3 W × 24 D in · 172 lb", "1.25 in seawater, 1 in chilled water."],
    ["VARCX72", 72000, [{ v: 230, hz: 60, phase: 1, fla: 27.2, flaHeat: 25.8, breaker: 50 }, { v: 230, hz: 60, phase: 3, fla: 15.9, flaHeat: 15.7, breaker: 30 }, { v: 460, hz: 60, phase: 3, fla: 9.9, flaHeat: 12.6, breaker: 20 }], "24 H × 13.3 W × 24 D in · 190 lb", "1.25 in seawater, 1 in chilled water."],
    ["VARCX120", 120000, [{ v: 230, hz: 60, phase: 1, fla: 46, flaHeat: 37, breaker: 80 }, { v: 230, hz: 60, phase: 3, fla: 20.1, flaHeat: 28.3, breaker: 50 }, { v: 460, hz: 60, phase: 3, fla: 16, flaHeat: 21.5, breaker: 40 }], "30.4 H × 16.1 W × 32 D in · 315 lb", "Two 1.25 in seawater inlets and outlets, 1.5 in chilled water."],
  ] as const).map(([model, btu, volts, dims, conn]): UnitModel => ({
    id: `dometic-${model.toLowerCase()}`,
    kind: "chiller",
    brand: "Dometic",
    family: "VARCX variable-capacity titanium chiller",
    model: `${model} (${btu / 12000} ton, modulating)`,
    btu,
    voltages: volts.map((x) => ({ ...x })),
    refrigerant: "410A",
    metering: "eev",
    compressor: "variable",
    controls: ["VARCX PLC chiller control (PGD1 / 7 in touchscreen)", "Load-shed input", "Up to 6 stages on one panel"],
    pumpGpm: Math.round(btu / 12000) * 3,
    loopGpm: Math.round(btu / 12000) * 3,
    notes: chillerNotes([
      `Inverter runs the compressor from 30 Hz to 240 Hz with an EEV holding superheat; capacity range ${btu / 4000 * 1000}–${btu} BTU/h. Ramp start, so there is no locked-rotor inrush and no LRA on the sheet.`,
      `${conn} Electric box 14.2 × 11.7–14.2 × 4.1 in, mounts on top, on the back or on a bulkhead. Eco mode caps power; Normal / Econo / Boost on single-stage installs.`,
      "FLA is rated at 85 °F seawater cooling / 50 °F heating and changes with water temperature. Breaker shown is a typical size for the FLA; the plate carries the MCA and max breaker.",
      "PLC alarm defaults: CW high temp 125 °F, freeze 36 °F, low suction 60 psi after 180 s, 6 retries then lockout, inverter alarm 15 retries. Faults must be acknowledged on the active-alarm screen before a stage re-enables.",
      "A2L-version units ship with a refrigerant leak detector; a 'leak detector fault' on an R-410A unit means the controller is configured for a sensor that is not fitted.",
    ]),
    source: "Dometic VARCX Series spec sheet 2025 + VARCX PLC IOM 4445104433 INT24 2025-05",
    verified: true,
    visual: { layout: "chiller", titanium: true, eboxRemote: true, stages: 1 },
    dims,
    photo: { src: "/training/varcx.jpg", credit: "Dometic VARCX spec sheet 2025" },
  })),

  /* ---------------- chilled-water air handlers ---------------- */
  cwah("dometic-atl12hv", "ATL low-profile open-top air handler", "ATL12HV", 12000, [B(230, 60, 1.8, 5, 10.5)], 3, [
    "Open-top horizontal draw-through unit, 8.1 in high: the replacement for a horizontal Slimline. Removable top panel for service, stronger and quieter blowers. ATL12 and ATL18 have two blowers and two duct rings.",
    "3 gpm loop flow, 350 cfm at 0.3 in static, 1/2 in FPT water, 5/8 in tube-stub drains. Optional 1 kW heat (two elements, 10.5 A). Valve defaults to the left of the coil; add R to the model for right-hand.",
    "Suspend from above or deck-mount with the supplied brackets. ATL24HV is the one single-blower model (1.5 kW heat recommended, 2 kW max).",
  ], "Dometic ATL Air Handlers leaflet (specifications table) + airhandler IOM L-2812", true, "8.1 H × 31.6 W × 17.9 D in", { src: "/training/atl.jpg", credit: "Dometic ATL leaflet" }),
  cwah("dometic-atl24dc", "ATL low-profile open-top air handler", "ATL24DC (WhisperCool DC blower)", 24000, [B(230, 60, 2.3, 5, 8.8)], 6, [
    "Brushless DC 'WhisperCool' blower version: quieter and the speed is set by the knob on the DC blower board, not a tapped motor. Amps listed are at free air and fall at lower speed or higher static.",
    "6 gpm loop flow, 670 cfm, 10 in high, 42.9 in wide. 9 in duct, 1.5 kW optional heat. ATL36DC is the two-blower 36K sibling (9 gpm, 1,000 cfm, 10 A breaker).",
    "DC blowers need the board's DC supply: on a Unity board it makes its own 10 V DC; on older boards a DC adapter.",
  ], "Dometic ATL Air Handlers leaflet (DC table)", true, "10 H × 42.9 W × 20.5 D in", { src: "/training/atl.jpg", credit: "Dometic ATL leaflet" }, { dcBlower: true }),
  cwah("dometic-atv12hv", "ATV vertical slim air handler", "ATV12HV", 12000, [B(230, 60, 0.7, 5, 5.1)], 3, [
    "Vertical coil for places with no depth: 7.9 in deep, 24.1 in tall, 19.2 in pan width. The replacement for a vertical Slimline, meant to be ducted.",
    "3 gpm loop, 370 cfm, 1/2 in FPT water and drain, 6 in duct, optional 1 kW heat. Insulated components so it does not sweat; foam-lined anti-slosh pan.",
    "Secure the base with the supplied clips only; they stop it walking, nothing more. Valve defaults to the right of the coil (blower side); add -L for left.",
  ], "Dometic ATV Air Handlers leaflet (specifications table) + airhandler IOM L-2812", true, "24.1 H × 19.2 W × 7.9 D in", { src: "/training/atv.jpg", credit: "Dometic ATV leaflet" }),
  cwah("dometic-atv24dc", "ATV vertical slim air handler", "ATV24DC-LP (WhisperCool DC)", 24000, [B(230, 60, 2.3, 5, 15.3)], 6, [
    "DC-blower low-profile configuration (LP; SQ = square). 6 gpm, 670 cfm, 29.9 in tall, 10.8 in deep, 8 in duct, 3 kW heat option (15.3 A).",
    "Blower amps are at free air: lower speed or more static = fewer amps, so a 'low amp' blower is not a fault on these.",
  ], "Dometic ATV Air Handlers leaflet (DC table)", true, "29.9 H × 22.8 W × 10.8 D in", { src: "/training/atv.jpg", credit: "Dometic ATV leaflet" }, { dcBlower: true }),
  cwah("dometic-au18dc", "Gold series AU-DC air handler", "AU18DCZ 7MR 230V", 18000, [B(230, 60, 2.3, 5)], 4.5, [
    "Gold series AU with the WhisperCool DC blower, vibration-isolation clips and a rotatable blower on a band clamp (insulate the ring). 2.3 A at 230 V, 5 A breaker, 38 lb, 7 in mount ring.",
    "Mount on grommets and sleeves plus two front clips (four points). Always connect the two rear drains; the front drain is optional. PVC hose barbs, three wraps of tape.",
    "Breathe Easy UV + PCO purifier is a factory option on AU units and retrofits easily; it is not a filter.",
  ], "dometic.com AU18DCZ product data + airhandler IOM L-2812 (AU section)", true, "13.4 H × 16.7 D in (listing)", { src: "/training/au.jpg", credit: "Marine Air lit book 2015 (AU)", small: true }, { dcBlower: true }),
  cwah("dometic-fancoil-ap5", "Fan Coil AP (tempered water, 3-way valve)", "Fan Coil AP5 3WV", 9200, [B(230, 50, 0.6, 5)], 2.3, [
    "European-built Dometic fan coil (same family as the Condaria range: MINI, COMPACT, JUNIOR, GIANT, APM, AP1–AP12, TWIN). AP5 = 9,200 BTU, 470 m³/h (about 280 cfm) at medium speed, 53 dB(A). 230 V 50/60 Hz; amps are typical.",
    "3WV = motorized 3-way vent valve with built-in bypass: the arrow on the valve body points with the water flow; loop stays moving when the cabin is satisfied. Fan rotates on all models except APM and AP12.",
    "Control: 2- or 3-speed selector switch or a 10-speed display; one controller can run several fan coils in a cabin. In auto, the fan drops to the programmed minimum as the room approaches set point.",
    "No cooling with the fan running: check loop pressure (manual says hold ~10 mT at rest, refill to 15 mT), bleed the coil at its vent valve, then the 3-way actuator.",
  ], "Dometic fan coil IOM 4445104151 AMER3 2024-02 (MINI…AP…TWIN) — amps typical", false, undefined, { src: "/training/fancoil-ap.jpg", credit: "Dometic fan coil IOM 2024", small: true }),
  cwah("dometic-fancoil-ap12", "Fan Coil AP (tempered water, 3-way valve)", "Fan Coil AP12", 24000, [B(230, 50, 1.3, 5)], 6, [
    "Largest AP: 24,000 BTU, 950 m³/h (about 560 cfm), 55 dB(A). Fan installs horizontally only (a special vertical version exists). Amps are typical; use the plate.",
    "Filters are model-specific (AP12, AP10-N/-7, AP8…): the parts list in the IOM has the numbers.",
  ], "Dometic fan coil IOM 4445104151 AMER3 2024-02 — amps typical", false, undefined, { src: "/training/fancoil-ap.jpg", credit: "Dometic fan coil IOM 2024", small: true }),
];
