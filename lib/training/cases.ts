/**
 * Real service calls, distilled from the 2019–2026 job calendar (7,314 events,
 * ~2,050 with written findings). Vessel names and customers are stripped. Each
 * case drives the simulator with `set`, and the quiz shows what the tech found
 * and how it was fixed after you answer. `jobs` is the approximate number of
 * calendar entries in that category, so techs know what they will actually see.
 */
import type { Fault } from "./faults";
import type { RefParams } from "./ref-model";
import type { ElecParams } from "./elec-model";
import type { CwahParams } from "./cwah-model";
import type { SystemKind } from "./types";

const SC_DX: SystemKind[] = ["sc", "dx"];
const ALL_REF: SystemKind[] = ["sc", "dx", "chiller"];

/** Same jobs, worded for a self-contained or split unit instead of the chiller they were logged on. */
const SC_SHELLS = {
  c: "Unit shutting down on HPF. Strainer was just cleaned by the crew.",
  found: ["Found unit shutting down on high pressure fault", "Strainer clean, overboard stream still weak", "Found thru-hull slightly restricted, cleared with nitrogen", "Found shells in the inlet hose between the thru-hull and the pump", "Replaced the hose section, flushed the unit"],
  fix: "Nitrogen-cleared the thru-hull, replaced the shelled inlet hose, flushed. Recommended a diver check the scoop.",
};
const SC_CAP_OIL = {
  c: "Salon unit shows compressor on but it isn't running. There's oil in the electric box.",
  found: ["Found salon unit with a blown run cap, electric box covered in oil", "SmartStart showing low-voltage fault"],
};
const SC_BURNT = {
  c: "Master stateroom unit tripping its breaker and there's a burnt smell in the electric box.",
  found: ["Found unit tripping breaker", "Found wiring burnt and touching the electric box"],
};

/** Water-side causes look the same on the gauges; any of them counts as the right direction. */
const WATER_SIDE = ["Clogged seawater strainer", "Thru-hull / inlet hose restricted", "Worn impeller / tired seawater pump", "Seawater pump air-locked", "Scaled / fouled seawater coil"];

export const REF_CASES: readonly Fault<RefParams>[] = [
  {
    id: "c-strainer-mud", kinds: ALL_REF, set: { strainer: 85 }, ans: "Clogged seawater strainer", accept: WATER_SIDE, jobs: 495,
    c: "Several units shutting off on HPF. Boat has been sitting at the dock for a few weeks.",
    teach: "Weak seawater flow drives head pressure straight into the HP switch. Overboard stream first, then the strainer basket and casing.",
    found: ["Upon arrival found several systems shutting off on HPF", "Inspected sea strainers, found baskets packed with mud and debris", "Cleaned baskets and casings, reinstalled", "Checked water flow at the thru-hull, found flow good", "Pressure tested, all units now running at specs"],
    fix: "Cleaned strainer basket and casing. Recommended a flush at the next service.",
  },
  {
    id: "c-thruhull-shells", kinds: ALL_REF, set: { thruhull: 80 }, ans: "Thru-hull / inlet hose restricted", accept: WATER_SIDE, jobs: 190,
    c: "Chiller shutting down on high pressure fault. Strainer was just cleaned by the crew.",
    teach: "Clean strainer, still no stream: the restriction is upstream of it. Nitrogen the thru-hull and the inlet hose; shells love the hose from the manifold.",
    found: ["Found chiller shutting down on high pressure fault", "Found thru-hull slightly restricted, cleared with nitrogen", "Found shells in hoses from SW manifold to chiller plant", "Removed both manifolds and cleaned", "Flushed chiller and hoses"],
    fix: "Nitrogen-cleared the thru-hull, cleaned manifolds, flushed. Recommended a diver check the scoop.",
    byKind: {
      sc: SC_SHELLS, dx: SC_SHELLS,
    },
  },
  {
    id: "c-impeller", kinds: ALL_REF, set: { impeller: 80 }, ans: "Worn impeller / tired seawater pump", accept: WATER_SIDE, jobs: 165,
    c: "All units shutting off on HPF. Crew says the strainer is clean and water comes in fine.",
    teach: "Strainer clean, thru-hull flow good, still a weak stream: open the pump face. A deteriorated impeller or pitted pump head moves almost nothing.",
    found: ["Found units shutting off on HPF", "Inspected strainer and basket, clean", "Checked water flow at thru-hull, good", "Removed pump face, found impeller completely deteriorated and pump head pitted out"],
    fix: "Replaced pump head and impeller with the spare on board, new seal kit, re-plumbed and tested.",
  },
  {
    id: "c-airlock-haulout", kinds: ALL_REF, set: { airlock: true }, ans: "Seawater pump air-locked", accept: WATER_SIDE, jobs: 113,
    c: "Boat just came back from the yard. AC runs a minute then shows HP fault. No water overboard.",
    teach: "After a haul-out the pump is full of air: impeller spins, no water moves. Bleed it, then re-check pressures because air-locks hide a second problem half the time.",
    found: ["Found units off on HPF", "Found no water going overboard and pump to be air-locked", "Bled pump", "Checked water flow at thru-hull, found flow poor", "Cleared with nitrogen"],
    fix: "Bled the pump, nitrogen-cleared the thru-hull. Units running at specs.",
  },
  {
    id: "c-scale-highhead", kinds: ALL_REF, set: { foul: 70 }, ans: "Scaled / fouled seawater coil", accept: WATER_SIDE, jobs: 567,
    c: "Good stream out the overboard, but units run high head and trip HPF on hot afternoons.",
    teach: "Flow is fine, head is high for the water temperature: the coil is insulated with scale and growth. Barnacle Buster / acid flush the condensers.",
    found: ["Found units running high head pressures", "Inspected sea strainer, clean", "Checked water flow at thru-hull, good", "Determined system needed to be flushed", "Plumbed and flushed condenser coils, cleared hoses with nitrogen"],
    fix: "Flushed all manifolds, hoses and condenser coils. Re-pressure tested, all units at specs.",
  },
  {
    id: "c-strainer-plus-flush", kinds: ALL_REF, set: { strainer: 40, foul: 55 }, ans: "Scaled / fouled seawater coil", accept: WATER_SIDE, jobs: 300,
    c: "Master stateroom off on HPF, and the other units are running warm too.",
    teach: "Cleaning the strainer helped but the pressures stayed high: two problems stacked. Flow then fouling, in that order.",
    found: ["Found master stateroom shutting off on HPF, several units running high head pressure", "Inspected sea strainer, muddy, cleaned and reinstalled", "Pressures still high with good flow", "Plumbed and flushed all systems"],
    fix: "Strainer cleaned, full flush, then checked charges on every unit.",
  },
  {
    id: "c-lowcharge-quickconnect", kinds: SC_DX, set: { charge: 60 }, ans: "Low charge (leak)", jobs: 1001,
    c: "Cabin compressor runs but it's not blowing cold.",
    teach: "Low suction, high superheat, low subcooling, low amps: it's starved. Nitrogen test and leak-search before you add a pound.",
    found: ["Found system not blowing cold", "Pressure tested, found unit nearly out of refrigerant", "Nitrogen charged and leak checked", "Found major leak at the quick-connect fitting"],
    fix: "Tightened the quick connect, vacuumed an hour, charged to specs.",
  },
  {
    id: "c-lowcharge-packing", kinds: SC_DX, set: { charge: 55 }, ans: "Low charge (leak)", jobs: 1001,
    c: "Dash AC keeps shutting off on LPF.",
    teach: "Immediate LPF after a few minutes of running is almost always a real low charge. The packing glands on the service valves are the first place to look.",
    found: ["Found dash AC shutting off on LPF", "Found system very low on refrigerant", "Charged to specs and checked for leaks", "Found leak at discharge packing gland"],
    fix: "Tightened the packing gland, stopped the leak, 1 lb R-422B.",
  },
  {
    id: "c-lowcharge-evap", kinds: SC_DX, set: { charge: 65 }, ans: "Low charge (leak)", jobs: 1001,
    c: "Crew quarters unit iced up solid.",
    teach: "Ice with high superheat and low pressures is a low charge, not airflow. Airflow problems freeze with low superheat.",
    found: ["Found unit iced up", "Pressure tested, found unit low on gas", "Leak searched, found leak at the evaporator coil"],
    fix: "Took model and serial for a replacement coil; topped off to get them through the weekend.",
  },
  {
    id: "c-overcharged-topped", kinds: SC_DX, set: { charge: 135 }, ans: "Overcharged", jobs: 40,
    c: "Another shop topped it off last week. Now it runs 14 amps and trips on hot afternoons.",
    teach: "Amps above the plate with high head and high subcooling: too much refrigerant. Recover and dial it in; a 16K on 115 V should sit near 10 A.",
    found: ["Found compressor not coming on, burnt L2 wire on the run cap", "Repaired wire, unit ran at 14 A against a 10.4 A plate", "Unit was overcharged", "Dialed charge to about 115/350 psi, unit running at 10 A"],
    fix: "Repaired the burnt lead, recovered to the correct charge, cleaned strainer.",
  },
  {
    id: "c-ncg-after-repair", kinds: SC_DX, set: { ncg: 70 }, ans: "Air / non-condensables in system", jobs: 60,
    c: "Unit was just repaired and recharged. Head pressure looks high for the water temperature.",
    teach: "Head higher than the seawater explains with normal flow and clean coil: air was left in. Recover, evacuate to 500 microns, weigh in a fresh charge.",
    found: ["Found evacuation not holding", "Pressure tested with nitrogen, pressure dropping", "Found discharge quick connect leaking at the splitter manifold"],
    fix: "Fixed the leak, proper evacuation, charged by weight.",
  },
  {
    id: "c-restriction-drier", kinds: SC_DX, set: { restr: 70 }, ans: "Restriction (drier / metering device)", jobs: 142,
    c: "Poor cooling. The last tech added refrigerant and it didn't help.",
    teach: "Looks like a low charge until you read subcooling: it's high, because liquid is stacking up behind the restriction. Feel for a cold spot at the drier.",
    found: ["Found unit running low suction with high superheat", "Subcooling high", "Found temperature drop across the filter drier"],
    fix: "Replaced the bi-flow drier, evacuated and recharged by weight.",
  },
  {
    id: "c-filter-froze", kinds: SC_DX, set: { filter: 80 }, ans: "Dirty filter / blocked return air", jobs: 312,
    c: "Weak air from the vents, and water pours out of the unit after it shuts off.",
    teach: "Low airflow drops suction and superheat until the coil freezes; the water is the ice melting. Clean the filter and the coil face before touching the gauges.",
    found: ["Found unit iced over", "Found return filter packed", "Cleaned filter and coil face, let the coil thaw", "Pressures returned to specs"],
    fix: "Cleaned filters, checked drains, re-tested. No refrigerant added.",
  },
  {
    id: "c-duct-detached", kinds: SC_DX, set: { filter: 70 }, ans: "Dirty filter / blocked return air", jobs: 120,
    c: "Cabin unit runs cold at the unit but the room never cools, and it keeps freezing.",
    teach: "Low airflow across the coil: suction and superheat drop until it freezes, and the cabin never sees the cold air. On the gauges a detached duct or closed vents read exactly like a blocked filter or return; the rig can only show you the airflow, so the call is airflow. On the boat you walk the duct run next.",
    found: ["Found duct work detached in the forward stateroom", "Reattached and checked for leaks", "Found damper in the galley duct restricting airflow"],
    fix: "Re-hung the duct, opened the damper, verified supply air temperature.",
  },
  {
    id: "c-blower-dead-ice", kinds: SC_DX, set: { blower: 0 }, ans: "Blower not running", jobs: 186,
    c: "No air from the vents at all. You can hear the unit running.",
    teach: "No airflow: suction crashes, the coil freezes, liquid floods back. Blower cap first, then the blower itself.",
    found: ["Found blower not coming on when called", "Tested capacitor, found it bad", "Replaced cap, blower still dead on one unit", "Determined blower motor bad"],
    fix: "New blower cap on one unit, new blower on the other.",
  },
  {
    id: "c-rv-stuck-heat", kinds: SC_DX, set: { mode: "heat", rvStuck: true, sw: 68, cabin: 64 }, ans: "Reversing valve not shifting", jobs: 26,
    c: "Heat setting blows cold air. Cooling works fine.",
    teach: "In heat the unit is still running the cooling cycle. Voltage at the RV coil, coil resistance, then the valve. Tapping it is a diagnosis, not a repair.",
    found: ["Found unit running in cool when called for heat", "Found reversing valve stuck", "Tricked valve to shift and confirmed power at the coil"],
    fix: "Freed the valve to get them through, quoted a reversing valve replacement.",
  },
  {
    id: "c-heat-filter-hpf", kinds: SC_DX, set: { mode: "heat", filter: 75, sw: 68, cabin: 64 }, ans: "Dirty filter / blocked return air", jobs: 90,
    c: "Only trips in heat mode, usually 10 to 15 minutes after it starts.",
    teach: "In heat the indoor coil is the condenser. Blocked airflow sends head pressure to the HP switch. Same filter, opposite symptom.",
    found: ["Found unit tripping HPF in heat only", "Return filter and coil face dirty", "Cleaned, re-tested in heat for 30 minutes"],
    fix: "Cleaned filter and coil. No parts.",
  },
  {
    id: "c-hp-switch-bad", kinds: SC_DX, set: { hpSwitch: "bad" }, ans: "High-pressure switch / connection bad", jobs: 70,
    c: "Helm AC shuts off on HPF the moment it starts. Water flow is good.",
    teach: "An HPF with normal head pressure on the gauge is a switch or wiring fault, not a refrigerant fault. Check the push-on fittings at the switch and the board.",
    found: ["Found helm AC immediately shutting off on HPF", "Pressures normal", "Found push-on fitting at the high-pressure switch extremely loose"],
    fix: "Replaced the fitting; on another boat the switch itself was replaced.",
  },
  {
    id: "c-hp-wire-off", kinds: SC_DX, set: { hpSwitch: "wireOff" }, ans: "High-pressure switch wire off", jobs: 50,
    c: "Display says cooling and the blower runs, but the compressor never comes on.",
    teach: "The board sees an open HP switch as a fault it can't clear: no compressor call. Follow the switch wire to the board before you condemn the board.",
    found: ["Found cabin compressor not running", "Found high-pressure switch wire had come off", "Rewired, compressor started"],
    fix: "Reconnected the HP switch wire, then found the system low and fixed a leak at the quick connect.",
  },
  {
    id: "c-lp-switch-bad", kinds: SC_DX, set: { lpSwitch: "bad" }, ans: "Low-pressure switch bad", jobs: 40,
    c: "Master stateroom shuts off on immediate LPF. Charge was checked last month.",
    teach: "Immediate LPF with a healthy suction pressure on the gauge: the switch is lying. Replace it, then verify the charge is really right.",
    found: ["Found master stateroom shutting off on immediate LPF", "Suction pressure normal", "Removed and replaced the low-pressure switch", "Then found the unit legitimately a little low; charged to specs"],
    fix: "New LP switch, topped off, leak checked.",
  },
  {
    id: "c-chiller-pump-off", kinds: ["chiller"], set: { blower: 0 }, ans: "Chilled-water pump not running", jobs: 120,
    c: "Chiller shows FLOW fault every time it tries to start. Seawater is pouring out the overboard.",
    teach: "Seawater is fine, the loop isn't moving. The flow switch stays open, so no compressor. Circ pump, its breaker, then wiring.",
    found: ["Found CW pump tripping breaker for the chiller system", "Tested pump, found bearing bad causing the trip", "Took specs for replacement"],
    fix: "Replaced the chilled-water circ pump.",
  },
  {
    id: "c-chiller-loop-air", kinds: ["chiller"], set: { filter: 70 }, ans: "Air / closed valves in the chilled-water loop", jobs: 140,
    c: "Chiller runs, but the forward cabins never get cold. Loop temperature swings up and down.",
    teach: "Loop flow well below design with the pump running: air in the loop or isolation valves left closed. Low flow also freezes the brazed plate.",
    found: ["Found air handlers not getting proper water flow", "Added pressure to the loop and bled all air handlers", "Found chilled-water and seawater pumps wired backwards on one boat"],
    fix: "Topped off and bled the loop, corrected the pump wiring.",
  },
  {
    id: "c-chiller-freeze", kinds: ["chiller"], set: { blower: 35, cabin: 46 }, ans: "Low loop flow freezing the evaporator", jobs: 60,
    c: "Chiller trips on freeze protection after a few minutes, then runs again once it warms up.",
    teach: "Loop return already cold and the flow low: leaving water heads for 32 °F and the freeze stat opens. Fix the flow, not the stat.",
    found: ["Found chiller tripping freeze", "Found loop hoses to two cabins packed with rust and debris", "Cleared what could be cleared, re-plumbed manifolds"],
    fix: "Cleared the restricted hoses and re-pressurized the loop.",
  },
  {
    id: "c-chiller-flow-switch", kinds: ["chiller"], set: { flowSwitchBad: true }, ans: "Flow switch bad / board under-voltage", jobs: 45,
    c: "Chiller keeps giving a FLO code. Loop pump runs and the loop is full.",
    teach: "Good loop flow and still FLO: the switch itself, or the board isn't getting full voltage. We have found chillers running on 120 V from the panel.",
    found: ["Found unit giving FLO code", "Replaced flow switch, still shut off on FLO", "Tested power at the board, found only 120 V", "Breaker also only 120 V"],
    fix: "Recommended an electrician for the feed; flow switch replaced.",
  },
  {
    id: "c-chiller-coil-rupture", kinds: ["chiller"], set: { charge: 52 }, ans: "Low charge (leak)", jobs: 80,
    c: "Chiller 2 only runs when forced, and it isn't cooling the loop.",
    teach: "A chiller that loses its charge into the seawater side has a ruptured condenser coil: refrigerant pressure drops, water shows up where it shouldn't.",
    found: ["Found chiller 2 to have a ruptured coil", "Chiller 1 the only functioning chiller"],
    fix: "Quoted a replacement module; isolated chiller 2.",
  },
  {
    id: "c-chiller-sensor", kinds: ["chiller"], set: { hpSwitch: "bad" }, ans: "High-pressure switch / connection bad", jobs: 90,
    c: "VARC chiller faulting out. Display shows a supply temperature that can't be right.",
    teach: "When the control's own numbers are impossible, trust the gauges and the thermometer, then replace the sensor the board is reading.",
    found: ["Found chiller 1 supply sensor reading 118 °F", "Sensor bad", "Removed access and replaced sensor with new"],
    fix: "New VARC sensor, tested.",
  },
];

const ELEC_ALL: SystemKind[] = ["sc", "dx", "chiller"];

export const ELEC_CASES: readonly Fault<ElecParams>[] = [
  {
    id: "e-cap-blower", kinds: ELEC_ALL, set: { fanCap: "weak" }, ans: "Weak blower capacitor", jobs: 138,
    c: "Forward VIP blower won't come on, or runs slow and loud.",
    teach: "Blower caps are the most common electrical part we replace. Test it before you condemn the motor; match the µF and voltage.",
    found: ["Found blower not operational", "Removed cabinet access and tested", "Found blower capacitor bad"],
    fix: "3 µF blower cap, tested, cooling properly.",
  },
  {
    id: "e-cap-open", kinds: ELEC_ALL, set: { cap: "open" }, ans: "Run capacitor failed open", jobs: 100,
    c: "Compressor hums and clicks off every few seconds. Blower runs.",
    teach: "Locked-rotor amps with good voltage: breaker off, discharge, test the cap. OL means open.",
    found: ["Found compressor humming, not starting", "Tested run cap, read OL"],
    fix: "New run cap, verified amps against the plate.",
  },
  {
    id: "e-cap-oil", kinds: ELEC_ALL, set: { cap: "shorted" }, ans: "Shorted / bulged run capacitor", accept: ["Run capacitor failed open"], jobs: 40,
    c: "Chiller 2 shows compressor on but it isn't running. There's oil in the control box.",
    teach: "A blown cap leaves oil everywhere; the soft-start then throws low-voltage or cycle faults because the motor never gets going.",
    found: ["Found chiller 2 with a blown run cap, control box covered in oil", "SmartStart showing low-voltage fault"],
    fix: "Replaced the run cap, cleaned the box, SmartStart cleared after restart.",
    byKind: { sc: SC_CAP_OIL, dx: SC_CAP_OIL },
  },
  {
    id: "e-burnt-lead", kinds: ELEC_ALL, set: { compWireOff: true }, ans: "Compressor lead burnt off / off the terminal", jobs: 80,
    c: "Compressor not coming on. Happened once before on this boat.",
    teach: "Board calls, relay closes, no voltage at the compressor terminal: the lead is gone. Check why it burnt: loose spade, wire chase in the drain pan.",
    found: ["Found run wire burnt off the compressor again", "Found compressor common wire deteriorated from sitting in drain-pan water"],
    fix: "Cut back and re-terminated, re-routed the wire chase out of the pan, replaced start components.",
  },
  {
    id: "e-relay-board", kinds: ELEC_ALL, set: { relay: "open" }, ans: "Compressor relay not closing", jobs: 200,
    c: "Blower runs, display says cooling, but the compressor never starts. No hum.",
    teach: "No voltage at C to R while the board is calling, windings and cap test fine: the relay on the board is gone.",
    found: ["Found salon compressor not coming on when called", "Found compressor relay on the board blown", "Also found 195 V at the pedestal, fluctuating"],
    fix: "New control board; flagged the low dock voltage to the captain.",
  },
  {
    id: "e-triac-welded", kinds: ELEC_ALL, set: { relay: "welded", call: false }, ans: "Welded relay / triac stuck closed", jobs: 40,
    c: "Salon unit won't shut off and froze up overnight.",
    teach: "Compressor running with no call: the output is welded shut. It short-cycles, runs with no pump, and freezes the coil.",
    found: ["Found salon stuck on and frozen", "Found triac burnt closed, not shutting down the compressor when told"],
    fix: "Replaced the board / triac, thawed the coil, checked charge.",
  },
  {
    id: "e-keypad-blank", kinds: ELEC_ALL, set: { displayCable: "bad" }, ans: "Display cable / keypad bad", jobs: 150,
    c: "Keypad is blank. Breaker is on.",
    teach: "Board has power but nothing on the display: cable and RJ connectors first (corrosion), then swap a known-good keypad, then the board.",
    found: ["Found keypad blank", "Checked power at the control board, board had power", "Tested display cable with new, found no communication"],
    fix: "On one boat a new keypad; on another the RJ12 ends were cut and re-crimped.",
  },
  {
    id: "e-lowv-pedestal", kinds: ELEC_ALL, set: { vPct: 80 }, ans: "Low dock voltage", jobs: 60,
    c: "Compressor struggles and cuts out, worse in the afternoon. Boat is at the end of a long dock.",
    teach: "Voltage at the unit well under 90 % of plate even at the shore inlet: the dock supply is the problem. Document it before you replace parts.",
    found: ["Found LO AC fault", "195 V at the pedestal, fluctuating 190–197"],
    fix: "Reported to the marina; no parts.",
  },
  {
    id: "e-burnt-wiring", kinds: ELEC_ALL, set: { loose: true }, ans: "Loose / burnt connection", jobs: 100,
    c: "Chiller 3 tripping its breaker and there's a burnt smell in the control box.",
    teach: "Big voltage drop under load turns into heat at the bad connection. Look for discolored terminals and melted insulation.",
    found: ["Found chiller 3 tripping breaker", "Found wiring burnt and touching the control box"],
    fix: "Replaced the burnt wiring and connectors, re-terminated.",
    byKind: { sc: SC_BURNT, dx: SC_BURNT },
  },
  {
    id: "e-grounded", kinds: ELEC_ALL, set: { grounded: true }, ans: "Winding shorted to case", jobs: 30,
    c: "The ELCI trips the moment the thermostat calls for cooling. Blower alone runs fine.",
    teach: "C to ground reads near zero instead of OL. The compressor is done. Don't keep resetting the ELCI.",
    found: ["Found port upper salon compressor grounded", "Took model/serial for a replacement condensing unit"],
    fix: "Replaced the condensing unit.",
  },
  {
    id: "e-seized", kinds: ELEC_ALL, set: { seized: true }, ans: "Compressor seized", jobs: 57,
    c: "Salon compressor trips the breaker every time it tries to start.",
    teach: "Good cap, good windings, good voltage, still locked-rotor amps: mechanical. Replace the compressor and find out what killed it.",
    found: ["Found salon compressor tripping breaker", "Determined compressor locked up", "Took model and serial numbers for replacement"],
    fix: "New compressor and drier, evacuated, weighed in the charge.",
  },
  {
    id: "e-pump-relay", kinds: ELEC_ALL, set: { pumpRelay: true }, ans: "Pump not getting power (relay / trigger / fuse)", jobs: 90,
    c: "Compressor runs about a minute, then HPF. No water overboard, pump isn't even trying.",
    teach: "No voltage at the pump while the compressor runs: the pump output, trigger, or fuse is dead. The HPF is a symptom.",
    found: ["Found AC pump not coming on when called", "Found fuse blown, replaced with time-delay fuse", "On another boat the trigger was bad, replaced"],
    fix: "Fuse / trigger / pump relay replaced; HPF cleared.",
  },
  {
    id: "e-smartstart", kinds: ELEC_ALL, set: { relay: "open" }, ans: "Soft start (SmartStart) failed", accept: ["Compressor relay not closing"], jobs: 35,
    c: "Compressor won't start; SmartStart shows an overcurrent fault.",
    teach: "A failed soft-start behaves like an open relay: no voltage reaches the compressor. Confirm the board is calling, then bypass to test.",
    found: ["Found salon compressor not coming on when called", "Found SmartStart faulted on overcurrent", "Determined SmartStart bad"],
    fix: "New SmartStart (warranty, parts only).",
  },
];

export const CWAH_CASES: readonly Fault<CwahParams>[] = [
  {
    id: "w-valve-stuck", kinds: ["cwah"], set: { valve: "closed" }, ans: "Water valve stuck closed", jobs: 120,
    c: "Port salon blower runs full speed but the air is room temperature. Other cabins fine.",
    teach: "Water in and out read the same: no flow through this coil. Valve power from the board, then the actuator.",
    found: ["Tested all air handlers", "Found port salon motorized valve stuck closed", "Found forward stateroom valve broken"],
    fix: "Replaced the motorized valve.",
  },
  {
    id: "w-sensor-valve", kinds: ["cwah"], set: { valve: "closed" }, ans: "Water valve stuck closed", jobs: 60,
    c: "Master stateroom never cools. Valve clicks but nothing changes.",
    teach: "The valve won't open if the board's water sensor tells it the water isn't cold. Check the sensor reading before condemning the valve.",
    found: ["Bled air handlers", "Found master stateroom water sensor bad, valves not opening", "Replaced sensor"],
    fix: "New H2O sensor; valve opened and the unit cooled.",
  },
  {
    id: "w-airbound", kinds: ["cwah"], set: { airBound: true }, ans: "Air trapped in the coil", jobs: 90,
    c: "Cools a little, never gets cold. Started after the loop was drained for a repair.",
    teach: "A trickle of flow with the valve open: air sits in the top of the coil. Bleed until solid water.",
    found: ["Topped off chilled-water loop", "Uncovered and bled all air handlers"],
    fix: "Loop topped and bled; cooling restored.",
  },
  {
    id: "w-shutoff-closed", kinds: ["cwah"], set: { flow: 0 }, ans: "Supply / return shut-off valves closed", accept: ["Low loop flow to this handler"], jobs: 40,
    c: "Aft salon air handlers blow warm. Loop is cold at the chiller.",
    teach: "Someone closed the isolation valves. Zero flow at the coil with a cold loop: open the valves before anything else.",
    found: ["Found aft salon air handlers to have water valves closed", "Opened and checked for leaks"],
    fix: "Opened the shut-offs. No parts.",
  },
  {
    id: "w-hose-rust", kinds: ["cwah"], set: { flow: 30 }, ans: "Low loop flow to this handler", jobs: 50,
    c: "Two cabins on the same side barely cool. Everything else is fine.",
    teach: "Water out much warmer than water in with a healthy loop elsewhere: a restricted branch. Hoses packed with rust and debris are common on older loops.",
    found: ["Found port aft salon and port stateroom hoses packed with rust and debris", "Attempted to clear, unsuccessful", "Re-plumbed manifolds"],
    fix: "Replaced the restricted hoses.",
  },
  {
    id: "w-filter-sweat", kinds: ["cwah"], set: { filter: 80 }, ans: "Dirty filter / blocked return", jobs: 150,
    c: "Weak airflow and the coil sweats onto the carpet.",
    teach: "Little air across a cold wet coil: the air that passes is very cold and the rest of the coil sweats. Clean the filter.",
    found: ["Inspected all air handlers", "Cleaned filters as needed", "Ensured all drain lines working"],
    fix: "Filters cleaned on a service visit.",
  },
  {
    id: "w-drain", kinds: ["cwah"], set: { drainClog: 90 }, ans: "Condensate drain blocked", jobs: 324,
    c: "Water in the bilge under the air handler. Cooling is fine.",
    teach: "The pan fills because the drain can't keep up. Clear the line and the trap; if the unit sits low, pitch it.",
    found: ["Found master drain restricted", "Cleared as needed and pitched the unit", "Recommended raising the unit and pitching the drain pan"],
    fix: "Cleared the drain line, re-pitched the unit.",
  },
  {
    id: "w-warm-loop", kinds: ["cwah"], set: { cwIn: 58 }, ans: "Warm chilled-water loop (chiller problem)", jobs: 200,
    c: "Every cabin on the boat is weak, not just this one.",
    teach: "Water in is 58 °F instead of 45. The handler is doing all it can; go look at the chiller.",
    found: ["Found helm AC not cooling, controls reading 75 °F", "Air handlers not getting cold water", "Chiller 1 low on refrigerant"],
    fix: "Topped off the chiller, bled the loop.",
  },
  {
    id: "w-blower-cap", kinds: ["cwah"], set: { blower: 0 }, ans: "Blower not running (capacitor)", jobs: 138,
    c: "No air from the vents. Valve opens, water is cold.",
    teach: "The blower is the only real load on a chilled-water handler. Cap first, then bearings and the motor.",
    found: ["Found master stateroom blower not operational", "Found capacitor bad", "Removed and replaced with new"],
    fix: "Blower cap replaced.",
  },
];
