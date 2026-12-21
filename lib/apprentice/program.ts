import { MONTH_1_SESSIONS, MONTH_1_TEST } from "./month-01";
import { MONTH_2_SESSIONS, MONTH_2_TEST } from "./month-02";
import { MONTH_3_SESSIONS, MONTH_3_TEST } from "./month-03";
import { MONTH_4_SESSIONS, MONTH_4_TEST } from "./month-04";
import { MONTH_5_SESSIONS, MONTH_5_TEST } from "./month-05";
import { MONTH_6_SESSIONS, MONTH_6_TEST } from "./month-06";
import { MONTH_7_SESSIONS, MONTH_7_TEST } from "./month-07";
import { MONTH_8_SESSIONS, MONTH_8_TEST } from "./month-08";
import { MONTH_9_SESSIONS, MONTH_9_TEST } from "./month-09";
import { MONTH_10_SESSIONS, MONTH_10_TEST } from "./month-10";
import { MONTH_11_SESSIONS, MONTH_11_TEST } from "./month-11";
import { MONTH_12_SESSIONS, MONTH_12_TEST } from "./month-12";
import type { Month } from "./types";

/** The 12-month apprentice program: every month has two written weekend sessions and a test. */
export const PROGRAM: Month[] = [
  {
    n: 1,
    title: "Foundations",
    focus: "Seawater side and flushing, how an air conditioner moves heat, EPA 608, electrical safety.",
    goals: [
      "Trace a seawater loop from thru-hull to overboard and name what fails at each part",
      "Explain the four parts of the refrigeration cycle to a customer",
      "Know the EPA 608 types, the venting rule and recovery basics; start studying for Universal",
      "Read volts, amps and ohms safely on a live unit with a senior tech beside you",
    ],
    outline: [
      ["Seawater loop and pump", "Condenser flushing", "Refrigeration cycle in plain words", "Water-side sim drills"],
      ["EPA 608 Core and Type II", "Refrigerant families and A2L", "Volts, amps, ohms, shore power", "Meter and lock-out rules"],
    ],
    testTopics: ["Seawater loop order and failures", "Condenser ΔT", "Refrigeration cycle parts", "608 types, venting, cylinders", "Ohm's law, 115 vs 230 V, meter use"],
    sessions: MONTH_1_SESSIONS,
    test: MONTH_1_TEST,
  },
  {
    n: 2,
    title: "Plumbing and pumps",
    focus: "Everything on the water side: pumps, pump relays, strainers, thru-hulls, hose, condensate drains and manifolds.",
    goals: [
      "Size and select a seawater pump for one unit and for a manifold feeding several",
      "Wire and test a pump relay (PPR, Dometic PRM) and know why a pump runs when it should not",
      "Replace an impeller, rebuild a strainer, and bed a thru-hull the right way",
      "Lay out condensate drains that never back up into the pan",
    ],
    outline: [
      ["Centrifugal vs flexible-impeller pumps", "March, Calpeda, Cal pump families and GPM per ton", "Pump relays and triggering", "Hose, clamps, loops and air traps"],
      ["Thru-hulls, seacocks, scoop direction, bonding", "Strainer types and cleaning", "Condensate pans, drains, overboard vs sump", "Water-side sim: every fault"],
    ],
    testTopics: ["Pump sizing", "Relay wiring and triggers", "Hose routing rules", "Condensate drainage", "Thru-hull installation"],
    sessions: MONTH_2_SESSIONS,
    test: MONTH_2_TEST,
  },
  {
    n: 3,
    title: "A/C basics and refrigeration knowledge",
    focus: "Pressures, temperatures, superheat and subcooling: reading the system the way the gauges see it.",
    goals: [
      "Use a P-T chart for R-410A, R-407C, R-134a and R-22",
      "Measure superheat and subcooling on the rig and say what each one means",
      "Tell low charge, overcharge, restriction and bad flow apart from the readings",
      "Sit the EPA 608 Universal exam",
    ],
    outline: [
      ["Pressure-temperature relationship", "Saturation, superheat, subcooling", "Gauge set, hoses, scale, vacuum pump", "Rig: Refrigeration sim readings row by row"],
      ["Charging by superheat vs subcooling", "Metering devices: cap tube, TXV, EEV, CPV", "Evacuation and leak checking", "Rig: 10 Service calls on the Refrigeration tab"],
    ],
    testTopics: ["P-T chart", "Superheat and subcool", "Charge diagnosis", "Metering devices", "Evacuation"],
    sessions: MONTH_3_SESSIONS,
    test: MONTH_3_TEST,
  },
  {
    n: 4,
    title: "Self-contained units",
    focus: "The unit most of our calls are about: Dometic, Cruisair, Marine Air, Webasto and Mermaid self-contained systems.",
    goals: [
      "Know every component in the box by sight and by model family",
      "Run a full diagnostic on a self-contained unit from the keypad to the compressor terminals",
      "Program and troubleshoot the common keypads and control boards",
      "Replace a blower, capacitor, board and compressor cleanly",
    ],
    outline: [
      ["Unit anatomy by brand", "Control boards, keypads, parameters", "Blowers, speeds, duct static", "Rig: unit catalog walk-through"],
      ["Fault codes by brand", "Compressor diagnosis: windings, start gear", "Reversing valves and heat mode", "Rig: Service calls on three brands"],
    ],
    testTopics: ["Component ID", "Keypad programming", "Fault codes", "Compressor checks", "Reversing valve"],
    sessions: MONTH_4_SESSIONS,
    test: MONTH_4_TEST,
  },
  {
    n: 5,
    title: "Direct-expansion split systems",
    focus: "Remote condensing units, line sets and evaporators: the split-gas systems on bigger boats.",
    goals: [
      "Explain how a DX split differs from self-contained and from chilled water",
      "Braze and pressure-test a line set, evacuate it and charge by weight plus readings",
      "Troubleshoot a split with the condensing unit in one space and the evaporator in another",
      "Handle multi-evaporator condensing units and their valves",
    ],
    outline: [
      ["Split system layout, line-set sizing and routing", "Brazing with nitrogen", "Pressure test, evacuation, triple evac", "Charging by weight"],
      ["Evaporators, TXVs, blowers in remote boxes", "Condensing-unit controls", "Oil return and long lines", "Rig: DX units and faults"],
    ],
    testTopics: ["Split layout", "Brazing and nitrogen", "Evacuation targets", "Line-set rules", "Remote evaporator faults"],
    sessions: MONTH_5_SESSIONS,
    test: MONTH_5_TEST,
  },
  {
    n: 6,
    title: "Design and installation: self-contained and DX refits",
    focus: "From survey to sea trial: sizing, placing, ducting and wiring a new self-contained or split system.",
    goals: [
      "Size a unit for a cabin from the space, glass and deck exposure",
      "Lay out seawater, condensate, duct and electrical for a refit and write the parts list",
      "Install and commission a unit: start-up readings, keypad set-up, customer hand-off",
      "Write the estimate and the paperwork the way the shop needs it",
    ],
    outline: [
      ["BTU sizing rules", "Duct sizing, grilles, return air", "Seawater and condensate layout", "Electrical load, breakers, wire size"],
      ["Mounting, vibration, access", "Commissioning checklist", "Customer walk-through", "Estimate and paperwork"],
    ],
    testTopics: ["Sizing", "Duct and return air", "Wire and breaker sizing", "Commissioning readings", "Paperwork"],
    sessions: MONTH_6_SESSIONS,
    test: MONTH_6_TEST,
  },
  {
    n: 7,
    title: "Chilled-water air handlers",
    focus: "The cabin side of a chiller system: air handlers, valves, loop water and the controls that run them.",
    goals: [
      "Explain how chilled water carries cooling to each cabin and why the loop temperature matters",
      "Troubleshoot an air handler: valve, coil, blower, thermostat and loop ΔT",
      "Balance loop flow and bleed air from a loop",
      "Read the chilled-water sim and its faults",
    ],
    outline: [
      ["Chilled-water system overview", "Air handler anatomy", "Two-way and three-way valves, bypass", "Loop water: glycol, treatment, bleeding"],
      ["Air handler controls and keypads", "Coil freezing and condensate", "Loop flow balancing", "Rig: Chilled-water sim faults"],
    ],
    testTopics: ["Loop basics", "Air handler parts", "Valve operation", "Bleeding and balancing", "CW sim faults"],
    sessions: MONTH_7_SESSIONS,
    test: MONTH_7_TEST,
  },
  {
    n: 8,
    title: "Chillers I",
    focus: "Chiller modules, staging and controls: Cruisair TWLC, Dometic MCW and MCG, Marine Air.",
    goals: [
      "Identify chiller stages, their boards and the circulation pump controls",
      "Navigate the TWLC and Dometic chiller keypads, read faults and clear a lock-out",
      "Understand set points, staging and the loop-pump relay",
      "Read seawater and loop ΔT on a running chiller",
    ],
    outline: [
      ["Chiller layout and staging", "TWLC control: menus, faults, unlock", "Dometic MCW/MCG controls", "Circulation and seawater pumps"],
      ["Set points and staging logic", "Fault words: HPF, LPF, FLOW, FRZ", "Loop and seawater readings", "Rig: TWLC emulator drills"],
    ],
    testTopics: ["Staging", "TWLC menus and unlock", "Fault words", "Pump control", "Loop readings"],
    sessions: MONTH_8_SESSIONS,
    test: MONTH_8_TEST,
  },
  {
    n: 9,
    title: "Chillers II",
    focus: "Refrigeration side of chillers, pressure switches, freeze protection and the hard service calls.",
    goals: [
      "Diagnose a chiller stage from its gauges and the sim readings",
      "Set and verify high- and low-pressure switch points per refrigerant",
      "Find a frozen or fouled evaporator (brazed-plate or coaxial) and clean it",
      "Replace a compressor on a stage and recommission it",
    ],
    outline: [
      ["Stage refrigeration circuit", "Pressure switches and factory points", "Freeze protection and flow switches", "Rig: chiller faults and lock-outs"],
      ["Brazed-plate and coaxial evaporators", "Compressor replacement on a stage", "Recommissioning and staging test", "Case studies from our calls"],
    ],
    testTopics: ["Stage diagnosis", "Switch points", "Freeze and flow protection", "Evaporator cleaning", "Compressor replacement"],
    sessions: MONTH_9_SESSIONS,
    test: MONTH_9_TEST,
  },
  {
    n: 10,
    title: "Chiller refit",
    focus: "Designing and installing a chilled-water system on a refit: loads, pipe, pumps, air handlers and controls.",
    goals: [
      "Size chiller capacity and air handlers for a vessel",
      "Lay out the chilled-water loop: pipe size, pump head, expansion tank, insulation",
      "Plan electrical for the chiller and pumps",
      "Commission a new system and hand it off",
    ],
    outline: [
      ["Load calculation by cabin", "Loop pipe sizing and pump head", "Expansion tank, fill, glycol", "Insulation and condensation"],
      ["Chiller and pump electrical", "Air handler placement", "Commissioning and balancing", "Estimate and paperwork"],
    ],
    testTopics: ["Load calc", "Pipe and pump sizing", "Expansion and fill", "Electrical", "Commissioning"],
    sessions: MONTH_10_SESSIONS,
    test: MONTH_10_TEST,
  },
  {
    n: 11,
    title: "Electrical, in depth",
    focus: "Shore power, generators, inverters, three-phase, motors, boards and the meter work that separates techs.",
    goals: [
      "Read a wiring diagram for any unit in the catalog",
      "Diagnose compressors and motors: windings, start gear, megohm, locked rotor",
      "Understand 50 A and 100 A shore power, isolation transformers, generators and 3-phase",
      "Find voltage drop, bad connections and nuisance trips",
    ],
    outline: [
      ["Wiring diagrams by brand", "Motors: PSC, capacitors, soft starts", "Compressor testing: ohms, megohm, amps", "Rig: Electrical sim, every fault"],
      ["Shore power systems, ELCI, isolation transformers", "Generators, inverters, 3-phase", "Voltage drop and connections", "Control boards and relays"],
    ],
    testTopics: ["Diagrams", "Motor and compressor tests", "Shore power systems", "Voltage drop", "Boards and relays"],
    sessions: MONTH_11_SESSIONS,
    test: MONTH_11_TEST,
  },
  {
    n: 12,
    title: "Refresh and final",
    focus: "Every area again, fast, plus the final exam and a graded hands-on day.",
    goals: [
      "Pass the final exam across all eleven areas",
      "Complete a graded diagnostic on a self-contained unit, a DX split and a chiller",
      "Present one refit design from survey to commissioning",
    ],
    outline: [
      ["Water side, refrigeration, self-contained review", "DX and installation review", "Rig: timed Service calls, all three tabs"],
      ["Chilled water, chillers, electrical review", "Final exam", "Hands-on graded day at the shop"],
    ],
    testTopics: ["Everything from months 1 to 11"],
    sessions: MONTH_12_SESSIONS,
    test: MONTH_12_TEST,
  },
];

export const monthByNumber = (n: number): Month | undefined => PROGRAM.find((m) => m.n === n);
