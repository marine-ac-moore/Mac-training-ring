/** Mystery-fault scenarios for the quiz mode, filtered by system kind. */
import type { SystemKind } from "./types";
import type { RefParams } from "./ref-model";
import type { ElecParams } from "./elec-model";
import type { CwahParams } from "./cwah-model";

export interface Fault<P> {
  id: string;
  set: Partial<P>;
  ans: string;
  /** Customer complaint, in their words */
  c: string;
  /** What the readings should have told you */
  teach: string;
  kinds: SystemKind[];
  /** Other answers that count as the right direction (gauges alone can't split them) */
  accept?: string[];
  /** Real case file: what the tech found on board, step by step */
  found?: string[];
  /** How it was fixed */
  fix?: string;
  /** Roughly how many jobs like this are in our 2019–2026 calendar */
  jobs?: number;
  /** Complaint / case-file wording for other system types when the job was on a different kind of unit */
  byKind?: Partial<Record<SystemKind, KindText>>;
}

export interface KindText {
  c?: string;
  found?: string[];
  fix?: string;
}

/** The case as it should read on this kind of unit. */
export function forKind<P>(f: Fault<P>, kind: SystemKind): Fault<P> {
  const k = f.byKind?.[kind];
  return k ? { ...f, ...k } : f;
}

const REF_AIR: SystemKind[] = ["sc", "dx"];
const REF_ALL: SystemKind[] = ["sc", "dx", "chiller"];

export const REF_FAULTS: readonly Fault<RefParams>[] = [
  { id: "under", set: { charge: 68 }, ans: "Low charge (leak)", c: "AC runs all day but the cabin won't drop below 80°F. Vents are only slightly cool.", teach: "Low suction, high superheat, low subcooling and low amps together point to a low charge. Leak-search before you add refrigerant.", kinds: REF_ALL },
  { id: "over", set: { charge: 132 }, ans: "Overcharged", c: "Another shop \"topped it off\" last week. Now it cools poorly and trips HPF on hot afternoons.", teach: "High head, high subcooling, low superheat and high amps: too much refrigerant. Recover and weigh in the nameplate charge.", kinds: REF_ALL },
  { id: "filter", set: { filter: 80 }, ans: "Dirty filter / blocked return air", c: "Weak airflow from the vents, and water pours out of the unit after it shuts off.", teach: "Low airflow drops suction and superheat until the coil freezes. The water is the ice melting. Clean the filter and the coil face.", kinds: REF_AIR },
  { id: "strainer", set: { strainer: 88 }, ans: "Clogged seawater strainer", c: "Trips HPF a few minutes after starting. Worse since the boat sat at the dock for a month.", teach: "Weak seawater flow and climbing head pressure. Check the overboard stream, then the strainer basket.", kinds: REF_ALL },
  { id: "airlock", set: { airlock: true }, ans: "Seawater pump air-locked", c: "Boat was just hauled and splashed. AC trips HPF within a minute or two.", teach: "Pump runs but moves no water after a haul-out. Bleed the air and make sure the pump sits below the waterline.", kinds: REF_ALL },
  { id: "foul", set: { foul: 65 }, ans: "Scaled / fouled seawater coil", c: "Good stream out the overboard, but the unit runs high head and cools poorly on hot days.", teach: "Flow is normal but head is high for the water temperature: scale is insulating the coil. Acid-flush it.", kinds: REF_ALL },
  { id: "restr", set: { restr: 70 }, ans: "Restriction (drier / metering device)", c: "Poor cooling. Last tech added refrigerant and it didn't help.", teach: "Low suction and high superheat like a low charge, but subcooling is high. Liquid is stacking up behind a restriction. Check for a temperature drop across the drier.", kinds: REF_ALL },
  { id: "ncg", set: { ncg: 75 }, ans: "Air / non-condensables in system", c: "Unit was just repaired. Head pressure seems high for the water temperature.", teach: "Head is higher than the seawater temperature explains, and subcooling reads high. Air was left in during the repair. Recover, evacuate to 500 microns, recharge by weight.", kinds: REF_ALL },
  { id: "blower", set: { blower: 0 }, ans: "Blower not running", c: "No air from the vents at all. Unit sounds like it's running.", teach: "No airflow: suction crashes, the coil freezes, and liquid floods back to the compressor. Check blower power and the blower capacitor.", kinds: REF_AIR },
  { id: "rv", set: { mode: "heat", rvStuck: true, sw: 68, cabin: 64 }, ans: "Reversing valve not shifting", c: "Heat setting blows cold air. Cooling works fine.", teach: "In heat the unit is still running the cooling cycle. Check voltage at the RV coil, the coil resistance, then the valve.", kinds: REF_AIR },
  { id: "heatfilter", set: { mode: "heat", filter: 75, sw: 68, cabin: 64 }, ans: "Dirty filter / blocked return air", c: "Only trips in heat mode, usually 10 to 15 minutes after it starts.", teach: "In heat the indoor coil is the condenser. Blocked airflow sends head pressure to the HP switch.", kinds: REF_AIR },
  { id: "loop", set: { blower: 0 }, ans: "Chilled-water pump not running", c: "Chiller display shows a FLOW fault every time it tries to start. Seawater is pouring out the overboard.", teach: "Seawater is fine; the loop isn't moving. The flow switch stays open, so the compressor never gets a start. Check the circ pump, its relay and breaker.", kinds: ["chiller"] },
  { id: "loopair", set: { filter: 70 }, ans: "Air / closed valves in the chilled-water loop", c: "Chiller runs but the forward cabins never cool. Loop supply temperature swings up and down.", teach: "Loop flow is well below design with the pump running: air in the loop or isolation valves left closed. Low flow also freezes the brazed plate.", kinds: ["chiller"] },
  { id: "freeze", set: { blower: 35, cabin: 46 }, ans: "Low loop flow freezing the evaporator", c: "Chiller trips on freeze protection after a few minutes, then runs again once it warms up.", teach: "Loop return is already cold and the flow is low, so leaving water drops toward freezing and the freeze stat opens. Fix the flow, not the stat.", kinds: ["chiller"] },
];

export const ELEC_FAULTS: readonly Fault<ElecParams>[] = [
  { id: "capopen", set: { cap: "open" }, ans: "Run capacitor failed open", c: "Compressor hums and clicks off every few seconds. Blower runs.", teach: "Locked-rotor amps with good voltage. Breaker off, discharge, test the cap: it reads OL.", kinds: REF_ALL },
  { id: "capweak", set: { cap: "weak" }, ans: "Weak run capacitor", c: "Unit runs, but the compressor shell gets very hot and it cuts out after about 5 minutes.", teach: "Amps above RLA with good voltage, and the cap tests well below its rating. Replace with the same µF and voltage.", kinds: REF_ALL },
  { id: "start", set: { startOpen: true }, ans: "Open start winding", c: "Compressor hums and won't start. A new capacitor didn't fix it.", teach: "C to S reads open while C to R reads normal. Make sure the shell is cool first so you're not reading a hot overload.", kinds: REF_ALL },
  { id: "ground", set: { grounded: true }, ans: "Winding shorted to case", c: "The ELCI trips the moment the thermostat calls for cooling. Blower alone runs fine.", teach: "C to ground reads near zero ohms instead of OL. The compressor needs replacing.", kinds: REF_ALL },
  { id: "relay", set: { relay: "open" }, ans: "Compressor relay not closing", c: "Blower runs, display says cooling, but the compressor never starts. No hum.", teach: "No voltage at C to R while the board is calling. Windings and cap test fine.", kinds: REF_ALL },
  { id: "lowv", set: { vPct: 79 }, ans: "Low dock voltage", c: "Boat is at the end of a long dock. Compressor struggles and cuts out, worse in the afternoon.", teach: "Voltage at the unit is well under 90% of nameplate even at the shore inlet. The problem is the dock supply, not the boat.", kinds: REF_ALL },
  { id: "loose", set: { loose: true }, ans: "Loose / high-resistance connection", c: "Lights dim when the compressor starts, and there's a burnt smell near the panel.", teach: "Inlet voltage is fine but it drops a lot under load by the time it reaches the unit. Find the hot connection.", kinds: REF_ALL },
  { id: "revpol", set: { revPol: true }, ans: "Reverse polarity at shore power", c: "Owner says a red light on the panel is on. AC seems to work.", teach: "Neutral to ground reads 120 V at the inlet. Hot and neutral are swapped. Single-pole breakers then switch the wrong conductor.", kinds: REF_ALL },
  { id: "pump", set: { pumpRelay: true }, ans: "Pump not getting power (relay)", c: "Compressor runs about a minute, then the board shows HPF. No water comes out the overboard.", teach: "No voltage at the pump while the compressor runs. The pump relay output is dead, so the HPF is a symptom, not the cause.", kinds: REF_ALL },
];

export const CWAH_FAULTS: readonly Fault<CwahParams>[] = [
  { id: "valve", set: { valve: "closed" }, ans: "Water valve stuck closed", c: "Blower runs full speed but the air is room temperature. Other cabins are fine.", teach: "Water in and water out read the same and the coil is dry: no flow through this coil. Check valve power, then the actuator.", kinds: ["cwah"] },
  { id: "airbound", set: { airBound: true }, ans: "Air trapped in the coil", c: "Cools a little, never gets cold. Problem started after the loop was drained for a repair.", teach: "Water flow at this handler is a trickle even with the valve open: air sits in the top of the coil. Bleed it.", kinds: ["cwah"] },
  { id: "filter", set: { filter: 80 }, ans: "Dirty filter / blocked return", c: "Weak airflow and the coil sweats onto the carpet.", teach: "Little air across a cold wet coil: the air that does pass is very cold, and the rest of the coil sweats. Clean the filter.", kinds: ["cwah"] },
  { id: "warmloop", set: { cwIn: 58 }, ans: "Warm chilled-water loop (chiller problem)", c: "Every cabin on the boat is weak, not just this one.", teach: "Water in is 58°F instead of 45°F. The air handler is doing all it can; go look at the chiller.", kinds: ["cwah"] },
  { id: "drain", set: { drainClog: 90 }, ans: "Condensate drain blocked", c: "Water in the bilge under the air handler. Cooling is fine.", teach: "The pan fills because the drain can't keep up. Clear the drain line and the trap.", kinds: ["cwah"] },
  { id: "lowflow", set: { flow: 35 }, ans: "Low loop flow to this handler", c: "Last cabin on the loop. Cools slowly, worse when every other cabin is running.", teach: "Water out is much warmer than water in: the little water that arrives is used up. Balance the loop or check for a pinched hose.", kinds: ["cwah"] },
];

export function faultsFor<P>(all: readonly Fault<P>[], kind: SystemKind): Fault<P>[] {
  return all.filter((f) => f.kinds.includes(kind));
}

export type Grade = "right" | "direction" | "wrong";

/** Answers that count on this call: the one it was, plus the ones the readings alone can't rule out. */
export const acceptedAnswers = <P,>(f: Fault<P>): string[] => [f.ans, ...(f.accept ?? [])];

/** Did the trainee get it, or at least point the right way? Several picks are allowed when the call has several answers. */
export function grade<P>(f: Fault<P>, chosen: string | string[]): Grade {
  const picks = Array.isArray(chosen) ? chosen : [chosen];
  if (!picks.length) return "wrong";
  const ok = new Set(acceptedAnswers(f));
  if (picks.some((c) => !ok.has(c))) return "wrong";
  return picks.includes(f.ans) ? "right" : "direction";
}

const escapeHtml = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/** Result card HTML: verdict, the lesson, and the real case file when there is one. */
export function resultHtml<P>(f: Fault<P>, chosen: string | string[], strikes = 0): string {
  const g = grade(f, chosen);
  const head = g === "right" ? "Correct" : g === "direction" ? "Right direction" : "Not quite";
  const alsoOk = f.accept?.length ? ` The gauges alone can't rule out: ${f.accept.map(escapeHtml).join(", ")}.` : "";
  const was = (g === "direction" ? `On this boat it was: ${escapeHtml(f.ans)}.` : `It was: ${escapeHtml(f.ans)}.`) + alsoOk;
  const casefile = f.found
    ? `<div class="casefile"><p class="cf-h">From our job history${f.jobs ? ` · about ${f.jobs} calls like this since 2019` : ""}</p><ol>${f.found.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>${f.fix ? `<p class="cf-fix"><b>Fix:</b> ${escapeHtml(f.fix)}</p>` : ""}</div>`
    : "";
  const st = strikes ? `<br><span style="color:var(--crit)">Safety strikes on this call: ${strikes}.</span>` : "";
  return `<b>${head}</b> · ${was}<br>${escapeHtml(f.teach)}${st}${casefile}`;
}
