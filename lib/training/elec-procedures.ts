/**
 * Dometic's electrical troubleshooting procedures (DX Electronic Controls
 * class, Dec 2026) as live checklists, plus the fault catalog the Mystery
 * mode draws from and the parts a tech can condemn.
 */
import type { ElecParams, Hardware } from "./elec-model";
import type { SystemKind } from "./types";

export type Action =
  | { kind: "measure"; fn: string; a: string; b: string }
  | { kind: "jumper"; id: keyof ElecParams; on: boolean }
  | { kind: "swap"; what: "display" | "cable" }
  | { kind: "inspect"; what: string }
  | { kind: "toggle"; id: string; on: boolean }
  | { kind: "reset"; what: "board" }
  | { kind: "condemn"; part: string };

export interface ProcStep {
  text: string;
  done: (log: Action[]) => boolean;
}

export interface Procedure {
  id: string;
  title: string;
  when: string;
  source: string;
  steps: ProcStep[];
}

const measured = (log: Action[], a: string, b?: string, fn?: string): boolean =>
  log.some((x) => x.kind === "measure" && (!fn || x.fn === fn) && ((x.a === a && (!b || x.b === b)) || (x.b === a && (!b || x.a === b))));
const jumped = (log: Action[], id: keyof ElecParams): boolean => log.some((x) => x.kind === "jumper" && x.id === id && x.on);
const inspected = (log: Action[], what: string): boolean => log.some((x) => x.kind === "inspect" && x.what === what);
const swapped = (log: Action[], what: "display" | "cable"): boolean => log.some((x) => x.kind === "swap" && x.what === what);
const toggled = (log: Action[], id: string): boolean => log.some((x) => x.kind === "toggle" && x.id === id);

export const PROCEDURES: readonly Procedure[] = [
  {
    id: "display", title: "Digital display is not lighting up", when: "Keypad dark, breaker supposedly on.", source: "DX class deck p.76",
    steps: [
      { text: "Check the breaker (on, not tripped). Verify at the breaker output.", done: (l) => measured(l, "BRK") || toggled(l, "breaker") },
      { text: "Check the POWER light on the board.", done: (l) => inspected(l, "led") },
      { text: "Check power at the board: L1 to L2 on the terminal strip.", done: (l) => measured(l, "B_L1", "B_L2", "VAC") },
      { text: "Check the display connection for crossed pins and corrosion; only one display plugged in.", done: (l) => inspected(l, "cable") },
      { text: "Try a tester display cable and a known-good display before you condemn the board.", done: (l) => swapped(l, "cable") && swapped(l, "display") },
    ],
  },
  {
    id: "fan", title: "No fan operation", when: "Display lit, blower never runs.", source: "DX class deck p.77",
    steps: [
      { text: "Change fan speed from auto to manual at the display.", done: (l) => toggled(l, "fanManual") },
      { text: "Check power at the board: FAN L1 to L2 (load must be attached).", done: (l) => measured(l, "B_FAN", "B_L2", "VAC") },
      { text: "Check the unit wire loom for a loose butt connector.", done: (l) => inspected(l, "loom") },
      { text: "Jump the fan for testing: L1 to FAN L1 on the strip.", done: (l) => jumped(l, "jFan") },
      { text: "Test the fan itself: amps on the blower lead, or the cap on an AC blower / the 10 V supply on a DC blower.", done: (l) => measured(l, "FAN_M", undefined, "A") || measured(l, "FCAP_1", "FCAP_2", "µF") || measured(l, "DC_NC", "DC_GND", "VDC") },
    ],
  },
  {
    id: "comp", title: "Compressor will not operate, Cool / Heat indicator on", when: "Display says cooling, blower runs, compressor silent.", source: "DX class deck p.78–79, 151–154",
    steps: [
      { text: "Check the chilled-water jumper (JP1) next to the pressure-switch plug is not cut.", done: (l) => inspected(l, "jp1") },
      { text: "Voltage at COMP L1 to L2 on the strip, with the load attached.", done: (l) => measured(l, "B_COMP", "B_L2", "VAC") },
      { text: "Bypass the compressor: jumper L1 to COMP L1. If it runs, the board output is the problem.", done: (l) => jumped(l, "jComp") },
      { text: "At the compressor: voltage C to R and C to S (common is the purple / black wire).", done: (l) => measured(l, "C", "R", "VAC") },
      { text: "If everything runs but the compressor: capacitor first (µF, power off, discharged), then the overload (jump it or ohm it).", done: (l) => (measured(l, "CAP_1", "CAP_2", "µF") || measured(l, "CAP_1", "CAP_2", "Ω")) && (measured(l, "OL_1", "C", "Ω") || jumped(l, "jOverload")) },
      { text: "Windings: C–R, C–S, R–S and C to ground, shell cool.", done: (l) => measured(l, "C", "R", "Ω") && measured(l, "C", "S", "Ω") && measured(l, "C", "GND", "Ω") },
    ],
  },
  {
    id: "cont", title: "Compressor runs continuously", when: "Compressor on with the display off or satisfied.", source: "DX class deck p.80",
    steps: [
      { text: "Turn power off at the display (call off).", done: (l) => toggled(l, "call") },
      { text: "Breaker off.", done: (l) => toggled(l, "breaker") },
      { text: "Ohm COMP L1 to Power L1 on the strip. Zero ohms = the compressor relay is shorted: replace the board.", done: (l) => measured(l, "B_COMP", "B_L1", "Ω") },
    ],
  },
  {
    id: "hps", title: "High-pressure switch open all the time", when: "HPF on the display as soon as it calls, water flow is fine.", source: "DX class deck p.83",
    steps: [
      { text: "Check the HP/LP plug on the board is not connected backwards.", done: (l) => inspected(l, "hpsPlug") },
      { text: "Jump the switches at the board. If the unit runs, the switch circuit is the issue, not the board.", done: (l) => jumped(l, "jHps") },
      { text: "Ohm the HP switch and the LP switch, power off: closed reads near zero.", done: (l) => measured(l, "HPS_1", "HPS_2", "Ω") },
      { text: "Condenser too hot to touch is a water-flow problem, not a switch problem.", done: (l) => inspected(l, "overload") || measured(l, "PUMP_M", undefined, "A") },
    ],
  },
  {
    id: "pump", title: "Pump won't run (pump relay panel)", when: "Compressor runs, nothing overboard, HPF after a minute.", source: "DX class deck p.121–122",
    steps: [
      { text: "POWER LED lit on the pump relay? If not, test AC L1 to L2 in; power present and no light = replace the panel.", done: (l) => inspected(l, "prpLeds") || measured(l, "PRP_AC_L1", "PRP_AC_L2", "VAC") },
      { text: "Jump L1–L2 power to an unused A–B input. PUMP LED stays dark = replace the board.", done: (l) => jumped(l, "jPrpTrig") },
      { text: "Test volts at PMP L1 to L2 out.", done: (l) => measured(l, "PRP_PMP_L1", "PRP_PMP_L2", "VAC") },
      { text: "Jump L1 power to L1 pump. Pump still dead = pump cap or pump windings.", done: (l) => jumped(l, "jPrpPump") },
      { text: "No trigger at A–B: check the unit's board for PUMP L1 output.", done: (l) => measured(l, "PRP_A", "PRP_B", "VAC") || measured(l, "B_PUMP", "B_L2", "VAC") },
    ],
  },
];

/* ---------------------------------------------------------------- parts & faults */

export interface CondemnPart {
  id: string;
  label: string;
  /** parts not relevant to this hardware are hidden */
  show?: (H: Hardware) => boolean;
}

export const PARTS: readonly CondemnPart[] = [
  { id: "display", label: "Display / keypad" },
  { id: "cable", label: "Display cable" },
  { id: "twodisp", label: "Second display plugged in (unplug it)" },
  { id: "board", label: "Control board" },
  { id: "jp1", label: "JP1 CW jumper cut (reconnect it)" },
  { id: "softstart", label: "SmartStart / soft starter" },
  { id: "runcap", label: "Run capacitor" },
  { id: "ptcr", label: "PTCR start device", show: (H) => H.startAssist === "ptcr" },
  { id: "startrelay", label: "Start relay", show: (H) => H.startAssist === "relay" },
  { id: "startcap", label: "Start capacitor", show: (H) => H.startAssist === "relay" },
  { id: "overload", label: "Thermal overload" },
  { id: "lead", label: "Compressor lead / terminal" },
  { id: "compressor", label: "Compressor" },
  { id: "fancap", label: "Blower capacitor", show: (H) => !H.dcBlower },
  { id: "dcsupply", label: "DC blower 10 V supply / daughter board", show: (H) => H.dcBlower },
  { id: "loom", label: "Blower wire loom / butt connector" },
  { id: "fanmotor", label: "Blower motor" },
  { id: "hps", label: "High-pressure switch" },
  { id: "hpswire", label: "Pressure-switch wiring" },
  { id: "hpsplug", label: "HP/LP plug on backwards" },
  { id: "lps", label: "Low-pressure switch" },
  { id: "waterflow", label: "Not electrical: seawater flow" },
  { id: "airflow", label: "Not electrical: airflow (heat mode)" },
  { id: "pumpmotor", label: "Pump motor / cap" },
  { id: "prp", label: "Pump relay panel", show: (H) => H.prp },
  { id: "prpfeed", label: "Pump relay panel feed / breaker", show: (H) => H.prp },
  { id: "prptrigger", label: "Pump trigger wire from the unit", show: (H) => H.prp },
  { id: "valvecoil", label: "Reversing valve coil" },
  { id: "wiring", label: "Loose / burnt connection" },
  { id: "wire", label: "Undersized supply wire" },
  { id: "pedestal", label: "Reverse polarity at the pedestal" },
  { id: "dock", label: "Low dock voltage (no parts)" },
];

export interface ElecFault {
  id: string;
  label: string;
  set: Partial<ElecParams>;
  condemn: string[];
  c: string;
  teach: string;
  kinds?: SystemKind[];
  show?: (H: Hardware) => boolean;
}

const ANY = (): boolean => true;

export const FAULT_CATALOG: readonly ElecFault[] = [
  { id: "cap-open", label: "Open run capacitor", set: { cap: "open" }, condemn: ["runcap"], c: "Compressor hums and clicks off every few seconds. Blower runs.", teach: "Locked-rotor amps with good voltage. Breaker off, discharge, µF test: OL. Open caps often look brand new.", show: (H) => !H.triac || true },
  { id: "cap-weak", label: "Weak run capacitor", set: { cap: "weak" }, condemn: ["runcap"], c: "Runs, but the compressor shell gets very hot and it cuts out after a few minutes.", teach: "Amps above RLA with good voltage and the cap reads well under its rating. Match µF and voltage; a Rechi compressor wants a higher µF than the Tecumseh it replaced." },
  { id: "cap-shorted", label: "Shorted run capacitor", set: { cap: "shorted" }, condemn: ["runcap"], c: "Compressor won't start. There's oil inside the electric box.", teach: "Swollen top and oil: the cap shorted. Ohms across the terminals near zero. Clean the box and check the start relay if the unit has one." },
  { id: "ptcr-open", label: "Open PTCR", set: { ptcr: "open" }, condemn: ["ptcr"], c: "16K compressor hums and trips. New run cap didn't help.", teach: "Rotary compressors 16K and up use a PTCR start assist: about 37 ohms at room temperature, OL when it is gone.", show: (H) => H.startAssist === "ptcr" },
  { id: "startrelay-open", label: "Start relay coil open", set: { startRelay: "open" }, condemn: ["startrelay"], c: "Scroll compressor hums, won't start.", teach: "Potential relay: contacts 1–2 normally closed, coil 2–5 continuity. OL on the coil means no start assist.", show: (H) => H.startAssist === "relay" },
  { id: "startrelay-welded", label: "Start relay contacts welded", set: { startRelay: "welded" }, condemn: ["startrelay", "startcap"], c: "Start capacitor blew its oil out. Replaced it, blew again.", teach: "Welded relay contacts leave the start cap in the circuit; it overheats and blows. Always change the relay with the cap.", show: (H) => H.startAssist === "relay" },
  { id: "startcap-open", label: "Open start capacitor", set: { startCap: "open" }, condemn: ["startcap"], c: "Scroll compressor hums and trips the breaker.", teach: "µF test with the bleed resistor removed: OL. Check the relay that goes with it.", show: (H) => H.startAssist === "relay" },
  { id: "overload-open", label: "External thermal overload failed open", set: { overload: "open" }, condemn: ["overload"], c: "Blower runs, display cooling, compressor dead silent and cool.", teach: "Voltage at the lead side of the overload, none at common: the overload is open. Jump it or ohm it to prove it. A tripped overload never shows on the display." },
  { id: "overload-weak", label: "Weak thermal overload", set: { overload: "weak" }, condemn: ["overload"], c: "Compressor runs ten minutes then stops, runs again later. No fault code.", teach: "Voltage, water flow, amps against the plate, can temperature and pressures all check out: a weak or wrong-size overload." },
  { id: "lead-off", label: "Compressor lead burnt off", set: { compWireOff: true }, condemn: ["lead"], c: "Compressor not coming on. Happened once before on this boat.", teach: "Board calls, COMP L1 is live, nothing at the compressor terminal. Find why it burnt: loose spade, wire sitting in pan water." },
  { id: "run-open", label: "Open run winding", set: { runOpen: true }, condemn: ["compressor"], c: "Voltage at the compressor, no hum, no amps.", teach: "C–R reads OL with the shell cool. Compressor." },
  { id: "start-open", label: "Open start winding", set: { startOpen: true }, condemn: ["compressor"], c: "Compressor hums and won't start. A new capacitor didn't fix it.", teach: "C–S reads OL while C–R reads normal. Let the shell cool first so you are not reading a hot overload." },
  { id: "grounded", label: "Winding shorted to case", set: { grounded: true }, condemn: ["compressor"], c: "The ELCI trips the moment it calls for cooling. Blower alone runs fine.", teach: "C to ground near zero instead of OL. Do not keep resetting the ELCI." },
  { id: "seized", label: "Seized compressor", set: { seized: true }, condemn: ["compressor"], c: "Trips the breaker every time it tries to start.", teach: "Good cap, good windings, good voltage, still locked-rotor amps: mechanical." },
  { id: "relay-open", label: "Compressor relay not closing", set: { relay: "open" }, condemn: ["board"], c: "Blower runs, display says cooling, compressor never starts. No hum.", teach: "No voltage at COMP L1 while the board calls; jumper L1 to COMP L1 and it runs. Board." },
  { id: "relay-welded", label: "Compressor relay welded", set: { relay: "welded", call: false }, condemn: ["board"], c: "Unit won't shut off and froze up overnight.", teach: "Display off, breaker off, COMP L1 to Power L1 reads zero ohms: shorted relay. Replace the board." },
  { id: "softstart", label: "SmartStart failed", set: { softStart: "failed" }, condemn: ["softstart"], c: "Compressor won't start; the SmartStart shows an overcurrent fault.", teach: "A failed soft starter looks like an open relay from the board side. Bypass it to prove it." },
  { id: "board-dead", label: "Board power supply dead", set: { boardPsu: "dead" }, condemn: ["board"], c: "Keypad dark, breaker on.", teach: "Line voltage at L1–L2 on the strip and the POWER LED dark: the board. Prove the cable and display first, it takes two minutes." },
  { id: "mov", label: "MOV burnt (voltage spike)", set: { mov: "burnt", boardPsu: "dead" }, condemn: ["board"], c: "Keypad dead after a storm / generator hiccup.", teach: "The MOV is an indicator, not a fuse: the board took a spike. Replace the board and find the spike (generator transfer, bad shore connection)." },
  { id: "cw-jumper", label: "JP1 CW jumper cut", set: { cwJumperCut: true }, condemn: ["jp1"], c: "Brand-new install: cooling indicator on, blower runs, compressor never tries.", teach: "On a DX unit the CW jumper must be intact. Cut, the board runs the fan and valve like an air handler and never energizes COMP." },
  { id: "display-dead", label: "Display dead", set: { display: "dead" }, condemn: ["display"], c: "Keypad blank. Board POWER LED is lit.", teach: "Board has power, cable checks out, known-good display lights: the display." },
  { id: "cable-open", label: "Display cable corroded", set: { cable: "open" }, condemn: ["cable"], c: "Keypad blank. Breaker is on.", teach: "Board has power; a tester cable brings the display up. Cable." },
  { id: "cable-crossed", label: "Display cable crossed pins", set: { cable: "crossed" }, condemn: ["cable"], c: "New cable run, display never came up.", teach: "A VMD cable is a shielded CAT5 straight-through; a Marine Air cable is crossed. Wrong crimp on one end = no display." },
  { id: "two-displays", label: "Two displays plugged in", set: { twoDisplays: true }, condemn: ["twodisp"], c: "Added a second keypad for the stateroom, now neither works.", teach: "Only one display type at a time on these boards. The other socket must be empty." },
  { id: "fancap-weak", label: "Weak blower capacitor", set: { fanCap: "weak" }, condemn: ["fancap"], c: "Blower runs slow and loud, or won't come on.", teach: "Most common electrical part we replace. µF test before you condemn the motor.", show: (H) => !H.dcBlower },
  { id: "fancap-open", label: "Open blower capacitor", set: { fanCap: "open" }, condemn: ["fancap"], c: "Blower hums, doesn't turn.", teach: "FAN L1 to L2 reads line voltage, motor hums: cap. OL on the µF test.", show: (H) => !H.dcBlower },
  { id: "fan-loom", label: "Loose butt connector in the blower loom", set: { fanLoom: "loose" }, condemn: ["loom"], c: "Blower intermittent, finally quit.", teach: "FAN L1 live at the strip, nothing at the motor terminal: the loom. The deck's step 3 for a reason." },
  { id: "fan-relay", label: "Fan output on the board dead", set: { fanRelay: "open" }, condemn: ["board"], c: "No blower at all, compressor still runs.", teach: "Nothing at FAN L1 with the fan on manual; jumper L1 to FAN L1 and it runs. Board." },
  { id: "dc-no10v", label: "DC blower: no 10 V supply", set: { dcSupply: "no10v" }, condemn: ["dcsupply"], c: "WhisperCool blower dead. Unit has power.", teach: "DC blower needs 10 V DC (red) and a 0–10 V speed signal (yellow) against ground. Jumping L1 to FAN L1 only feeds the supply; no signal, no blower.", show: (H) => H.dcBlower },
  { id: "hps-water", label: "HP switch open: no seawater flow", set: { hps: "water" }, condemn: ["waterflow"], c: "HPF after a minute of running. Condenser coil too hot to touch.", teach: "Coil too hot to touch is a water-flow problem: pump, strainer, scoop. The switch is doing its job." },
  { id: "hps-air", label: "HP switch open in heat: no airflow", set: { hps: "air" }, condemn: ["airflow"], c: "HPF only in heat mode.", teach: "In heat the evaporator is the condenser: blocked return, dirty filter, crushed duct. Above 55 °F seawater it may cycle on HP anyway." },
  { id: "hps-switch", label: "HP switch failed open", set: { hps: "switch" }, condemn: ["hps"], c: "HPF the instant it calls. Water flow strong, coil cold.", teach: "Jump the switches at the board: runs. Ohm the HP switch power off: OL. Switch." },
  { id: "hps-wire", label: "Open wire to the pressure switch", set: { hps: "wire" }, condemn: ["hpswire"], c: "HPF right away on a new install.", teach: "Switch ohms closed, circuit still open at the plug: the wire or crimp." },
  { id: "hps-plug", label: "HP/LP plug on backwards", set: { hpsPlugReversed: true }, condemn: ["hpsplug"], c: "Board changed, now it faults HP all the time.", teach: "The plug fits both ways. Backwards, the board reads the wrong pair. Look before you ohm." },
  { id: "lps-open", label: "LP switch open", set: { lps: "open" }, condemn: ["lps"], c: "LPF as soon as it calls, charge is fine.", teach: "Jump at the board, then ohm the LP switch. Remember the 10-minute delay on some boards." },
  { id: "pump-relay-board", label: "Pump output on the board dead", set: { pumpRelay: true }, condemn: ["board"], c: "Compressor runs about a minute, then HPF. Pump isn't even trying.", teach: "No voltage at PUMP L1 while the compressor runs. Board output.", show: (H) => !H.prp },
  { id: "prp-nopower", label: "Pump relay panel has no power", set: { pumpRelayFault: "noPower" }, condemn: ["prpfeed"], c: "Every unit on the boat goes HPF. Pump dead.", teach: "POWER LED dark, nothing at AC L1–L2: the panel's own breaker or feed.", show: (H) => H.prp },
  { id: "prp-trigger", label: "Pump relay trigger missing", set: { pumpRelayFault: "trigger" }, condemn: ["prptrigger"], c: "This unit never brings the pump on; the others do.", teach: "Nothing at this unit's A–B input while its PUMP L1 is live: the trigger wire.", show: (H) => H.prp },
  { id: "prp-open", label: "Pump relay panel output dead", set: { pumpRelayFault: "open" }, condemn: ["prp"], c: "PUMP LED lit, no water.", teach: "PUMP LED on, nothing at PMP L1–L2. Jump L1 power to L1 pump and it runs: panel.", show: (H) => H.prp },
  { id: "prp-fuse", label: "Pump relay fuse open", set: { pumpRelayFault: "fuse" }, condemn: ["prp"], c: "Nothing overboard, pump LED lit.", teach: "The pump fuse is the first thing on a PR8X. Time-delay fuse, sized to the pump.", show: (H) => H.prp },
  { id: "pump-motor", label: "Pump windings open", set: { pumpMotor: "open" }, condemn: ["pumpmotor"], c: "Pump has voltage, doesn't run.", teach: "Volts at the pump terminals, no amps, OL across the windings: pump." },
  { id: "pump-cap", label: "Pump capacitor open", set: { pumpCap: "open" }, condemn: ["pumpmotor"], c: "Pump hums, won't turn.", teach: "Voltage present, motor hums: cap." },
  { id: "valve-coil", label: "Reversing valve coil open", set: { valveCoil: "open" }, condemn: ["valvecoil"], c: "Cools fine, won't heat. Pressures equalize when told to heat.", teach: "VALVE L1 live in heat, coil reads OL. Mid-seated valve reads equal pressures; a magnet on the body shows the piston." },
  { id: "loose", label: "Loose / burnt connection", set: { loose: true }, condemn: ["wiring"], c: "Lights dim when the compressor starts; burnt smell at the box.", teach: "Inlet fine, big drop at the unit under load. Heat at the bad lug." },
  { id: "undersized", label: "Undersized supply wire", set: { undersized: true }, condemn: ["wire"], c: "Unit fine at idle, voltage sags hard when it starts.", teach: "Drop grows with amps. 12 AWG minimum boat cable to the unit." },
  { id: "revpol", label: "Reverse polarity", set: { revPol: true }, condemn: ["pedestal"], c: "Red light on the panel. AC seems to work.", teach: "Neutral to ground reads line voltage at the inlet. The single-pole breaker then opens the wrong wire.", kinds: ["sc", "dx", "chiller"] },
  { id: "lowv", label: "Low dock voltage", set: { vPct: 72 }, condemn: ["dock"], c: "LO AC on the display, worse in the afternoon. End of a long dock.", teach: "Under the board's cut-in (85 V / 170 V) it will not start the compressor. Measure at the inlet and document it; no parts." },
];

export function faultsFor(H: Hardware, kind: SystemKind): ElecFault[] {
  return FAULT_CATALOG.filter((f) => (f.show ?? ANY)(H) && (!f.kinds || f.kinds.includes(kind)));
}

export const partLabel = (id: string): string => PARTS.find((p) => p.id === id)?.label ?? id;

/** Map an old-style case `set` onto the part the tech should condemn. */
export function condemnForSet(set: Partial<ElecParams>): string[] {
  if ("fanCap" in set) return ["fancap"];
  if ("cap" in set) return ["runcap"];
  if (set.compWireOff) return ["lead"];
  if (set.softStart === "failed") return ["softstart"];
  if ("relay" in set) return ["board"];
  if (set.displayCable === "bad" || "cable" in set) return ["cable", "display"];
  if ("vPct" in set) return ["dock"];
  if (set.loose) return ["wiring"];
  if (set.grounded || set.seized || set.runOpen || set.startOpen) return ["compressor"];
  if (set.pumpRelay) return ["board"];
  if (set.revPol) return ["pedestal"];
  if (set.undersized) return ["wire"];
  return ["board"];
}
