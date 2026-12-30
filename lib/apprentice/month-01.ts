import type { Question, Session } from "./types";

/** Month 1 — Foundations: seawater side & flushing, A/C basics, EPA 608, basic electrical. */

export const MONTH_1_SESSIONS: Session[] = [
  {
    id: "m1s1",
    when: "Weekend 1",
    title: "Seawater side, flushing, and how an air conditioner moves heat",
    lesson: [
      "A marine air conditioner is water-cooled. Instead of the big outdoor fan unit on a house, the heat picked up from the cabin is dumped into seawater that is pumped through the condenser coil and back overboard. No water flow, no cooling. Most of the service calls you will ever run start on the water side.",
      "The loop, in order: thru-hull with its seacock (the scoop faces forward so motion pushes water in; the seacock is the shut-off valve mounted right on the fitting and must be open) → sea strainer (catches grass, shells, barnacle chips) → seawater pump → condenser coil in the unit → overboard discharge above the waterline. The pump is centrifugal: it can only push water, it cannot pull air out of the line. That is why it must sit below the waterline with the hose rising steadily to it, and why a high loop or a dry strainer air-locks it.",
      "A healthy condenser warms the water about 10 °F on its way through. Feel the in and out hoses or read the training-rig tags: in warm, out warmer. If the outlet is barely warmer than the inlet the unit is not rejecting heat (compressor off or no refrigerant flow). If it is much hotter than 10 °F above, the flow is low: clogged strainer, closed seacock, worn impeller, growth in the condenser, or an air lock.",
      "Flushing: growth and scale inside the condenser tubes insulate the refrigerant from the water, so head pressure climbs and the unit trips on high pressure on a hot afternoon. We clean the coil with a dilute acid descaler (Barnacle Buster or equal) circulated through the condenser with a small pump and bucket, then flushed with fresh water. Always wear gloves and eye protection, keep the mix off painted and gelcoat surfaces, and never pump it through the raw-water pump of a unit that is running.",
      "The four parts of every refrigeration system: the compressor raises the pressure and temperature of the refrigerant gas; the condenser (seawater-cooled here) turns it back into a liquid by taking heat out; the metering device drops the pressure; the evaporator (the coil the blower pushes cabin air across) boils the refrigerant, which soaks up heat from the air. Heat always moves from hot to cold. The refrigerant is just the truck that carries it from the cabin to the sea.",
      "Numbers to know: 12,000 BTU per hour is one ton of cooling. A 16,000 BTU self-contained unit should drop the air about 15 to 20 °F between return and supply when it is working right. In reverse-cycle heat the loop runs backward through a reversing valve, so the seawater is the heat source: once seawater drops below roughly 40 °F there is little heat left to pull out of it.",
    ],
    tasks: [
      {
        id: "m1s1t1",
        kind: "read",
        text: "Read the Shop rules page start to finish, then the Troubleshooting guides under No cooling and Water side. Note five things that could cause damage to a boat during routine maintenance.",
        min: 30,
        prompt: "Your notes: five things from the Shop rules page and the two guides that could damage a boat during routine maintenance, one line each, and how you prevent each one.", links: [{ label: "Shop rules", href: "/safety" }, { label: "Troubleshooting: Not cooling", href: "/troubleshooting?category=not-cooling" }, { label: "Troubleshooting: Seawater flow", href: "/troubleshooting?category=water-flow" }] },
      {
        id: "m1s1t2",
        kind: "rig",
        text: "Open the Training Rig on a Dometic 16K self-contained unit. On the Refrigeration tab use the presets to close the seacock, clog the strainer, wear the impeller and air-lock the pump one at a time. Watch what happens to the seawater GPM tags, the water-out temperature, head pressure and the fault word.",
        min: 45,
        prompt: "One line per fault (closed seacock, clogged strainer, worn impeller, air-locked pump): what the GPM tags, water-out temperature, head pressure and fault word did.", links: [{ label: "Rig: Refrigeration tab", href: "/tech/training?tab=refrigeration&unit=dometic-gtx16" }] },
      {
        id: "m1s1t3",
        kind: "rig",
        text: "Switch the Refrigeration tab to Service call mode and work five calls with your name entered. Your calls appear below as you work them.",
        min: 30,
        calls: { sim: "Refrigeration", n: 5 }, links: [{ label: "Rig: Refrigeration tab", href: "/tech/training?tab=refrigeration&unit=dometic-gtx16" }] },
      {
        id: "m1s1t4",
        kind: "write",
        text: "Describe the seawater loop from thru-hull to overboard.",
        min: 15,
        prompt: "List every part in order and say what goes wrong at each one. What do you check first when a customer says the unit runs but blows warm?",
      },
      {
        id: "m1s1t5",
        kind: "write",
        text: "Explain the refrigeration cycle in your own words to a customer.",
        min: 15,
        prompt: "Start at the compressor and end back at the compressor. Name every component the refrigerant passes through in order (compressor, condenser, metering device, evaporator, and the reversing valve if the unit heats), say what each one does, and why the seawater matters. Keep it to the words you would actually say on the boat.",
      },
      { id: "m1s1t6", kind: "shop", text: "At the shop with Mr. Moore or a senior tech: trace a real refrigerant circuit from the compressor back to the compressor, naming the technical term for each part as you go. Then set up the bucket and show how to flush a condenser coil. Take a photo of the setup and keep it for your records.", min: 45 },
    ],
  },
  {
    id: "m1s2",
    when: "Weekend 2",
    title: "EPA Section 608 and the electrical you need to be safe",
    lesson: [
      "Section 608 of the Clean Air Act is the federal law that says who may handle refrigerant and how. You need an EPA 608 card to buy refrigerant and to open a system. There are four certifications: Core (everyone), Type I (small appliances under 5 lb), Type II (high-pressure appliances: every marine A/C and chiller we touch), Type III (low-pressure chillers), and Universal (I, II and III). Get Universal. The exam is open to anyone, is given by approved testing organizations, and the card never expires.",
      "Rule one: never vent. Refrigerant may not knowingly be released to the air. Before opening any line you recover the charge into a DOT-approved recovery cylinder (gray body, yellow shoulder), filled to no more than 80 percent by weight. Small releases that happen while you make a good-faith effort to recover (de minimis) are allowed; dumping a system is not, and the fines run into tens of thousands of dollars per day.",
      "More 608 facts that come up on the exam and on the boat: never mix refrigerants in a cylinder or a system; never refill a disposable cylinder; a system that keeps losing charge has a leak that must be found and repaired, not topped off every spring; refrigerant sales are restricted to certified techs; keep records of what you recovered and what you charged. R-22 is an HCFC (ozone depleting, production ended 2020). R-410A, R-134a and R-407C are HFCs (no ozone harm but high global-warming potential, now being phased down). R-32 and R-454B are the new A2L refrigerants, mildly flammable, so no open flame and no brazing on a charged system.",
      "Pressure: R-410A runs at roughly 1.6 times the pressure of R-22. A gauge set and hoses rated for R-22 are not rated for R-410A, and a recovery cylinder rated for R-22 is not rated for R-410A either. Match the gauges, hoses, cylinder and scale to the refrigerant on the data plate.",
      "Electrical basics: volts push, amps flow, ohms resist. Ohm's law V = I × R; power P = V × I. Shore power in the US is 60 Hz single-phase: 115 V is one hot (black), one neutral (white) and a ground (green); 230 V is two hots (black and red, L1 and L2) 230 V apart plus ground, with or without a neutral. The same 16,000 BTU unit draws about half the amps on 230 V as it does on 115 V, which is why bigger boats run 230.",
      "Meter rules you never break: volts are measured across two points with the power on; amps are measured with the clamp around one conductor only (both conductors cancel to zero); ohms and continuity are measured only with the power off and the circuit isolated. The order never changes: the unit's own breaker off, open the box, meter the terminal block (L1 to L2, L1 to ground, L2 to ground, all zero), discharge run and start capacitors with an insulated screwdriver, do your dead checks, then breaker back on and troubleshoot live. That is the factory way, and it is the only way to read volts and amps on a running unit. Never pull the shore cord as a routine step; it kills every unit on the boat and the readings you came for. Water and 230 V share the same box on these units. Dry hands, insulated leads, one hand in the box.",
    ],
    tasks: [
      { id: "m1s2t1", kind: "study", text: "Study the EPA 608 Core and Type II material. Free study guides and practice tests are published by ESCO Group and by HVAC school sites; take the Core practice test here as often as you like (a new paper every time), and the Tech Assistant can quiz you on any 608 topic. Aim to sit the Universal exam by the end of month 3.", min: 60, links: [{ label: "EPA 608 study guide", href: "/tech/epa608?tab=guide" }, { label: "EPA 608 Core practice test", href: "/tech/epa608?tab=core" }, { label: "Tech Assistant", href: "/tech/assistant" }] },
      { id: "m1s2t2", kind: "read", text: "Read the Fault Codes page and find the fault that each of these would produce on a Dometic unit: closed seacock, dirty filter, low voltage at the dock.", min: 20, links: [{ label: "Fault Codes", href: "/fault-codes" }] },
      {
        id: "m1s2t3",
        kind: "rig",
        text: "Open the Electrical sim on the Training Rig. Measure line voltage, compressor amps and winding ohms on a healthy unit. Then switch to Service call mode and work three calls on the Electrical tab. Your calls appear below as you work them.",
        min: 40,
        calls: { sim: "Electrical", n: 3 }, links: [{ label: "Rig: Electrical tab", href: "/tech/training?tab=electrical&unit=dometic-gtx16" }] },
      {
        id: "m1s2t4",
        kind: "write",
        text: "Write the steps you take before you put a hand inside an electric box on a boat.",
        min: 15,
        prompt: "From the unit's breaker to the first live reading. Include what you do about capacitors and why you do not pull the shore cord.",
      },
      {
        id: "m1s2t5",
        kind: "write",
        text: "A 16,000 BTU unit is on a 115 V boat and the owner asks why the breaker keeps tripping on start.",
        min: 15,
        prompt: "What do you check, in order, and what would you tell the owner about 115 V versus 230 V?",
      },
      { id: "m1s2t6", kind: "shop", text: "At the shop: with the power off and verified, identify L1, L2, neutral and ground on a 230 V unit and on a 115 V unit. Then with power on and a senior tech beside you, read voltage at the terminal block and clamp amps on the compressor common wire.", min: 30 },
    ],
  },
];

export const MONTH_1_TEST: Question[] = [
  { id: "q1", q: "In a marine air conditioner, where does the heat taken out of the cabin end up?", choices: ["In the bilge under the unit pan", "In the seawater leaving the condenser", "In the air blown out a deck vent", "In the oil inside the compressor"], answer: 1, why: "Marine units are water-cooled: the condenser hands cabin heat to the seawater, which goes back overboard." },
  { id: "q2", q: "Put the seawater loop in the right order.", choices: ["Pump → strainer → thru-hull (seacock) → condenser → overboard", "Thru-hull (seacock) → strainer → pump → condenser → overboard", "Strainer → thru-hull (seacock) → pump → condenser → overboard", "Thru-hull (seacock) → pump → strainer → condenser → overboard"], answer: 1, why: "Water enters at the thru-hull, which carries the seacock valve on it, then the strainer, then the pump pushes it through the condenser and out the overboard fitting." },
  { id: "q3", q: "Why must a centrifugal seawater pump be mounted below the waterline with the hose rising to it?", choices: ["Its impeller must stay wet while the boat is stored", "Its bushing wears fast if the hose is above it", "It cannot pull air out of the line, so water must flood it", "It overheats unless seawater keeps the motor cool"], answer: 2, why: "A centrifugal pump pushes water but cannot clear air. Below the waterline with no high loops it floods itself and will not air-lock." },
  { id: "q4", q: "About how much warmer should the seawater leaving a healthy condenser be than the water going in?", choices: ["About 1 °F", "About 10 °F", "About 30 °F", "About 50 °F"], answer: 1, why: "Roughly 10 °F. Much more means low flow; barely any rise means the unit is not rejecting heat." },
  { id: "q5", q: "The seawater outlet is 28 °F hotter than the inlet and the unit trips on high pressure. Most likely cause?", choices: ["Blower running on its low speed", "Thermostat set too far below room", "Low water flow through the condenser", "Too much refrigerant in the system"], answer: 2, why: "A big temperature rise with a high-pressure trip points at water that is moving too slowly to carry the heat away: strainer, seacock, impeller, growth or an air lock." },
  { id: "q6", q: "What does flushing the condenser with a descaler fix?", choices: ["A noisy or dragging blower wheel", "Scale and growth inside the tubes", "A leaking reversing valve seat", "Refrigerant lost through a leak"], answer: 1, why: "Scale and marine growth inside the condenser insulate the refrigerant from the water and cut heat transfer; descaling restores it and brings head pressure back down." },
  { id: "q7", q: "Which part of the system drops the refrigerant pressure before the evaporator?", choices: ["The compressor", "The condenser", "The metering device", "The reversing valve"], answer: 2, why: "The metering device (cap tube, TXV or EEV) is the restriction between the high side and the low side." },
  { id: "q8", q: "One ton of cooling equals how many BTU per hour?", choices: ["6,000", "12,000", "16,000", "24,000"], answer: 1, why: "12,000 BTU/h is one ton." },
  { id: "q9", q: "A self-contained unit cooling properly should drop the air between return and supply by about:", choices: ["2 to 5 °F", "15 to 20 °F", "35 to 40 °F", "45 to 50 °F"], answer: 1, why: "A 15 to 20 °F split is the normal range on a running unit with good flow." },
  { id: "q10", q: "Reverse-cycle heat gives little heat when seawater is below about:", choices: ["80 °F", "65 °F", "40 °F", "20 °F"], answer: 2, why: "In heat mode the seawater is the heat source; below roughly 40 °F there is not much left to pull out of it." },
  { id: "q11", q: "Which EPA 608 certification covers marine air conditioners and chillers?", choices: ["Type I (small appliances)", "Type II (high-pressure)", "Type III (low-pressure)", "None (boats are exempt)"], answer: 1, why: "Marine A/C and chillers are high-pressure appliances, so Type II (or Universal) is required." },
  { id: "q12", q: "How full may a refrigerant recovery cylinder be filled?", choices: ["100 % by weight", "90 % by weight", "80 % by weight", "50 % by weight"], answer: 2, why: "80 percent by weight leaves room for expansion as the cylinder warms." },
  { id: "q13", q: "A system has lost charge three springs in a row. The right call is:", choices: ["Convert it to a different refrigerant", "Find and repair the leak, then recharge", "Top it off with the pound it needs", "Charge it and add a leak-stop additive"], answer: 1, why: "Repeated loss means a leak. Topping off is venting on a schedule; the leak gets found and fixed." },
  { id: "q14", q: "R-410A runs at about what pressure compared with R-22?", choices: ["About half of R-22", "About the same as R-22", "About 1.6 times R-22", "About 5 times R-22"], answer: 2, why: "R-410A pressures are roughly 1.6 times R-22, so gauges, hoses and cylinders must be rated for it." },
  { id: "q15", q: "R-32 and R-454B are classed A2L. What does that change on the job?", choices: ["No recovery is required before opening it", "No mixing with R-410A in the same system", "No bare-hand contact, the vapor is toxic", "No open flame or brazing near a charged system"], answer: 3, why: "A2L means mildly flammable. Treat them with the same recovery rules plus no ignition sources near a charge." },
  { id: "q16", q: "Ohm's law:", choices: ["V = I × R", "V = R ÷ I", "I = V × R", "P = I ÷ V"], answer: 0, why: "Volts equal amps times ohms." },
  { id: "q17", q: "On US 230 V single-phase shore power the two hot legs are usually colored:", choices: ["White and green", "Black and red", "Green and yellow", "Blue and brown"], answer: 1, why: "Black (L1) and red (L2) are the hots; white is neutral and green is ground." },
  { id: "q18", q: "The same unit wired for 230 V instead of 115 V will draw:", choices: ["About twice the amps", "About the same amps", "About half the amps", "About four times the amps"], answer: 2, why: "Power stays the same, so doubling the voltage halves the current." },
  { id: "q19", q: "You clamp your amp meter around both the hot and the neutral of a running blower. The meter reads:", choices: ["Twice the blower amps", "Close to zero amps", "The blower amps alone", "Half the blower amps"], answer: 1, why: "The two currents are equal and opposite, so they cancel. Clamp one conductor only." },
  { id: "q20", q: "Before you touch a run capacitor you should:", choices: ["Kill the breaker, verify zero volts, then discharge it with an insulated screwdriver", "Kill the breaker, then short the terminals with bare needle-nose pliers", "Kill the breaker, then spray the terminals with contact cleaner", "Kill the breaker, wait a minute, it drains itself through the motor"], answer: 0, why: "Breaker off and verified, then an insulated screwdriver across the terminals, the shop rule. Bare pliers put you in the path; contact cleaner does nothing for the charge; a cap does not reliably drain itself. Breaker back on afterward to troubleshoot live." },
];
