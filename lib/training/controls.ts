/**
 * Control boxes, keypads, cables, adapters and pump relays — the stuff in the
 * electric box and on the bulkhead. Facts come from the Dometic "DX Electronic
 * Controls Overview & Troubleshooting" class deck (3-25), the field notices and
 * the manuals in the NAS library; see `source` on each entry. Diagrams are
 * rendered pages of those documents under /training/diagrams.
 */

export type Connector = "rj11-6" | "rj45-8" | "idea-bus";
export type Lineage = "Cruisair" | "Marine Air" | "Dometic" | "Condaria";

export interface Diagram {
  src: string;
  caption: string;
}

export interface DisplayPort {
  type: Connector;
  label: string;
}

export type CompressorSwitch = "triac" | "relay-board" | "onboard-relay";
export type UnitKind = "sc" | "dx" | "chiller" | "cwah";

export interface Board {
  id: string;
  name: string;
  short: string;
  maker: Lineage;
  years: string;
  parts: string[];
  ports: DisplayPort[];
  compressorSwitch: CompressorSwitch;
  /** Name of the switching part as it appears on the Set-up card (default by compressorSwitch) */
  switchLabel?: string;
  /** What actually closes the compressor circuit, in the tech's words */
  switchNote: string;
  /** Unit kinds this board is sold for; omitted = DX / self-contained family (any unit) */
  kinds?: UnitKind[];
  pumpOutput: string;
  sensor: string;
  /** Triac or snubber leakage: an open output still shows some volts with no load */
  phantomVolts: boolean;
  /** Only one display type may be plugged in at a time (Unity/DGLC) */
  oneDisplayOnly: boolean;
  notes: string[];
  diagrams: Diagram[];
  source: string;
}

export type KeypadStyle = "smx2" | "smxir" | "smxht" | "q3" | "qht" | "passport" | "passport2" | "passportio" | "elite" | "smarttouch" | "captouch" | "vmd" | "idea" | "twlc";

export interface FirmwareQuirk {
  /** Board ids this quirk applies to */
  boards: string[];
  effect: "nocomms" | "cycling";
  text: string;
}

export interface Keypad {
  id: string;
  name: string;
  maker: Lineage;
  years: string;
  connector: Connector;
  style: KeypadStyle;
  buttons: string[];
  /** Fault display vocabulary on this keypad */
  faultWords: Record<"HPF" | "LPF" | "LAC" | "ASF" | "FIL" | "PLF", string>;
  notes: string[];
  /** Which board ids this keypad is meant for (empty = any board with the right jack) */
  nativeBoards: string[];
  quirks: FirmwareQuirk[];
  diagrams: Diagram[];
  source: string;
  /** Factory photo of the keypad (from the Dometic controls class deck) */
  photo?: string;
  /** Photo of the older revision, shown when "an older one off the boat" is selected */
  photoOld?: string;
  /** Unit kinds this keypad is sold for; omitted = DX / self-contained family (any unit) */
  kinds?: UnitKind[];
}

export interface Adapter {
  id: string;
  name: string;
  /** keypad side */
  from: Connector;
  /** board side */
  to: Connector;
  /** board ids it is sold for; empty = any */
  boards: string[];
  note: string;
}

export interface PumpRelay {
  id: string;
  name: string;
  maker: Lineage | "Micro Air";
  switching: "triac" | "relay" | "solid-state";
  stations: string;
  maxAmps: string;
  notes: string[];
  diagrams: Diagram[];
  source: string;
}

const D = (name: string, caption: string): Diagram => ({ src: `/training/diagrams/${name}.jpg`, caption });

export const BOARDS: readonly Board[] = [
  {
    id: "a288",
    name: "A-288 SMXII Power/Logic board",
    short: "A-288 (SMXII)",
    maker: "Cruisair",
    years: "A-288C to Aug 2009 · A-288D 2009–Oct 2021",
    parts: ["A-288D", "retro to U-board 298002254"],
    ports: [{ type: "rj11-6", label: "Keypad CXP (6-pin)" }],
    compressorSwitch: "triac",
    switchNote: "Off-board A-548 triac closes the compressor circuit on DX. On a chilled-water air handler (PLTX-HVSTAT) the same triac output feeds HEAT L1 instead: the board runs the valve from the REV terminal and the triac runs the heater.",
    pumpOutput: "Pump L1 from the board to the pump or pump relay trigger",
    sensor: "Cruisair 3K 4-pin TSEP in the return air",
    phantomVolts: true,
    oneDisplayOnly: false,
    notes: [
      "The 'A288 box': SMXII, SMXir and SMXht keypads on the 6-pin CXP cable. Our calendar has the board at about $407.",
      "A-288D changed the high-pressure switch wiring: the old A-284 retrofit wiring (HP switch in the compressor common) damages the D board. FN 299-C10.",
      "On air handlers: open circuit at the L/P terminals = valve opens for cooling; jumper L/P = valve opens for heating. If the valve never energizes the board is bad; if it does, check the change-over stat.",
      "Obsolete October 2021. Replacement is the U-board retro kit 298002254 (DX or TW boxes).",
      "Triac tip: with the compressor lead off, a triac output still reads some volts to L2. Load it before you condemn anything.",
    ],
    diagrams: [
      D("a288-board", "A-288 board in an air-handler box: REV terminal, L/P terminals, display jacks (2016 A-288D troubleshooting)"),
      D("a288-wiring-ah", "AT air handler with PLTX-HVSTAT SMXII box: CXP keypad, TSEP sensor, A-548 triac on HEAT (drawing 082712)"),
      D("a288-cw-board", "A-288D chilled-water box, terminal layout"),
      D("a288-jumpers", "A-288D jumpers and settings"),
      D("a288-retrofit-wiring", "FN 299-C10: HP switch wiring change for A-288D boards in A-284 retrofit kits"),
      D("a288-retro", "A-288D obsoleted 2021: U-board retro kit 298002254 with plate"),
      D("smx-family", "Cruisair SMX family: SMX, SMX Network, SMXII, SMXIR, SMXHT"),
    ],
    source: "2016 A-288D Troubleshooting AH deck, FN 299-C10, DX controls class 3-25",
  },
  {
    id: "qlogic",
    name: "Q-Logic Power/Logic board",
    short: "Q-Logic",
    maker: "Cruisair",
    years: "Oct 2007 – Dec 2019",
    parts: ["4240800 DX", "701800004 DX", "701800005 TW / modulating", "relay board 4120050", "triac A-548", "retro to U-board 298001896"],
    ports: [{ type: "rj11-6", label: "Q3 / Qht display (RJ12 6-pin CXP)" }, { type: "rj11-6", label: "Inside / outside temp (RJ12)" }],
    compressorSwitch: "relay-board",
    switchNote: "Originally the off-board A-548 triac. From Nov 2009 a separate little relay board (4120050) sits on the same two studs and does the compressor switching; it's more tolerant of surges than the triac. Aux heat still uses an off-board triac (35 A).",
    pumpOutput: "Pump output from the board, 7-lug terminal strip",
    sensor: "Cruisair 3K 4-pin, plus optional outside, seawater and humidity sensors",
    phantomVolts: true,
    oneDisplayOnly: false,
    notes: [
      "Only the Q3 and Qht displays talk to it (they carry a 'Compatible with Q-Logic only' sticker). SMX keypads plug in but do not communicate.",
      "Fan output 6 A, valve 1/2 A, heater (off-board triac) 35 A. Display and sensor cables 75 ft maximum.",
      "STQ/SQF/SLQ self-contained and RQ/FQ condensing units. The relay board and the A-548 triac are interchangeable in an emergency.",
      "Obsolete Dec 2019. Retro kit 298001896 to a U-board (will NOT work with SQUF units or TW boxes).",
    ],
    diagrams: [
      D("qlogic-board", "Q-Logic power/logic board features and part numbers"),
      D("qlogic-relay-box", "STQ electric box with the 4120050 compressor relay board in the triac position (FN 292-I09)"),
      D("qlogic-relay-fn", "FN 292-I09: relay board replaces the A-548 triac"),
      D("qlogic-wiring", "Q-Logic tempered-water wiring diagram (L-2962)"),
      D("qlogic-triac", "Q-Logic off-board triac for aux heat"),
      D("qlogic-specs", "Q-Logic specifications: outputs, cable lengths, sensors"),
      D("qlogic-faults", "Q3 / Qht fault and error codes"),
    ],
    source: "FN 292-I09, Q-Logic TW manual L-2962, DX controls class 3-25",
  },
  {
    id: "passportio",
    name: "Passport I/O board",
    short: "Passport I/O",
    maker: "Marine Air",
    years: "2003 – ~2015 (out of production)",
    parts: ["335424 older", "4220020 newer", "4220023 network + DC blower", "4220030 network"],
    ports: [{ type: "rj45-8", label: "Display (8-pin, reversed cable)" }, { type: "rj45-8", label: "Service sensor" }],
    compressorSwitch: "onboard-relay",
    switchNote: "Compressor, pump and valve relays are on the board; the fan runs through a triac limited to 6 A (two shaded-pole or three split-capacitor blowers).",
    pumpOutput: "Pump relay on the board (Pump L1)",
    sensor: "Marine Air 10K 6-pin in the display, optional alt air / outside / service sensors",
    phantomVolts: true,
    oneDisplayOnly: false,
    notes: [
      "115/230 V dual-mode power supply behind a 275 V MOV; a burnt MOV means voltage spikes. Check the MOV and that the fan triac is tight.",
      "All relay outputs have snubber capacitors, so there is some voltage leakage across open contacts: a meter can show volts on an 'off' output with no load.",
      "Electric heater relay depopulated since 12/05 (rev F+): use the valve output for an optional heater.",
      "Display cable 75 ft max, RJ-45 with reversed connections. Conformal coating resists moisture but the board is not waterproof.",
      "Passport I/O compact display: no penguin. Old style: big penguin facing left.",
    ],
    diagrams: [
      D("passportio-board", "Passport I/O board labeled: relays, fan triac, MOV, line filter, sensors, display cable"),
      D("io-vs-unity", "Passport I/O vs U-board terminal strip: L1/L2 land in different places"),
      D("passportio-display", "Passport I/O display legend (compact and legacy)"),
      D("passportio-program", "Passport I/O program chart (P-16 SC default on new displays)"),
      D("passportio-faults", "Passport I/O fault codes: ASF, FIL, HPF, LAC, LPF, PLF"),
      D("passportio-comms", "'---' or '888': board not recognizing the display"),
      D("captouch-dx-wiring", "Generic DX wiring diagram for an 8-pin cabin control (CapTouch manual)"),
    ],
    source: "DX controls class 3-25, CapTouch manual L5119",
  },
  {
    id: "unity",
    name: "Unity (U-Control) board",
    short: "Unity",
    maker: "Dometic",
    years: "Jun 2015 – present (Micro Air / ICM)",
    parts: ["223100502 DX", "263400602 CW", "223100500 retro from I/O", "223100503 network (CAN)"],
    ports: [{ type: "rj45-8", label: "MA display (8-pin)" }, { type: "rj11-6", label: "CA display (6-pin)" }, { type: "rj45-8", label: "Alt air sensor" }],
    compressorSwitch: "onboard-relay",
    switchNote: "Uses the relay on the board for the compressor, pump and valve; fan through a triac. Rev L put the compressor snubber back — important when the board drives a contactor on a 48K.",
    pumpOutput: "Pump L1 / Pump L2 relay on the board",
    sensor: "Either: JP5 'RES SEL' jumper picks Marine Air 10K 6-pin or Cruisair 3K 4-pin (Rev E+). Cut JP5 for MA sensors.",
    phantomVolts: true,
    oneDisplayOnly: true,
    notes: [
      "Separate jacks for each family: an 8-pin Marine Air display OR a 6-pin Cruisair keypad. Only one display type at a time; the other socket must be empty.",
      "Supports Passport I/O, Elite, Easy Touch, Qht and SMXII. Older Passport displays won't work with newer Unity boards and vice versa ('---' / '888').",
      "Elite displays with software A14 and older, and A15, will not work with the Unity board. FN 330-I16: Elite + U-board rapid compressor cycling, DX units shipped Jun 2015–Sep 2016.",
      "SMXir keypads: Carduff 2002–2005 may not work on the U-board without the CXP cable mod (solder blue to drain). Etratech and Micro Air keypads work.",
      "Revisions: C/D two jumpers (JP1 CW, JP2 LP switch) and a DC adapter for DC blowers; E screw-on DC connector + JP5; F 'RES SEL'; G/H through-hole jacks, snubber jumpers; K/L current, snubber back on compressor.",
      "Reset: breaker off, unplug display, breaker on, off, reconnect display, on. Makes its own 10 V DC for DC blowers.",
    ],
    diagrams: [
      D("unity-connectors", "U-board connectors and terminals labeled (MA display, CA display, H2O in/out, DC, L1/L2, Comp, Pump, Fan, Valve)"),
      D("unity-revs", "U-board revisions C–D, E, F, G–L"),
      D("unity-revl", "U-board Rev K–L current version, snubber circuit back on compressor"),
      D("io-vs-unity", "Passport I/O vs U-board: new connector locations, DC output added"),
      D("unity-icm", "ICM U-board with DC blower terminals (GND / SIG / 10V)"),
      D("unity-comp-continuous", "Compressor runs continuously: ohm COMP L1 to Power L1 with power off, zero = shorted relay, replace board"),
      D("unity-bypass", "Bypassing the compressor on a U-board for testing"),
      D("elite-unity-fn", "FN 330-I16: Elite displays with U-board, rapid cycling"),
      D("uboard-ftk", "FTK May 2016: U-Control board replaces SMXII 1st gen and Online Net boards"),
      D("smxir-vendors", "SMXir keypads by three vendors: which ones work on a U-board"),
      D("sensors-3k-10k", "4-pin RJ11 3K (Cruisair) vs 6-pin RJ12 10K (Marine Air) sensors; JP5 Bimini jumper"),
    ],
    source: "DX controls class 3-25, FN 330-I16, FTK 2016-05-27, SMXIR keypad note 2016",
  },
  {
    id: "dglc",
    name: "DGLC (Dometic Global Logic Control) board",
    short: "DGLC",
    maker: "Dometic",
    years: "2023 – present ('DOC' board, full launch Jan 2025)",
    parts: ["223100511 board", "223110203 network daughter board", "290342611 N2K adapter", "222000265 legacy-to-VMD cable kit"],
    ports: [{ type: "rj45-8", label: "MA display (Passport I/O, Elite, Smart Touch, CapTouch)" }, { type: "rj45-8", label: "Temperature probe" }, { type: "rj45-8", label: "CAN jack: VMD2.5 / VMD2.6 (shielded CAT-6, new cable)" }],
    compressorSwitch: "onboard-relay",
    switchNote: "Relays on the board; expansion slot for the NMEA 2000 / Scheiber / AirNet network card.",
    pumpOutput: "Pump relay on the board",
    sensor: "Marine Air 10K probe jack; VMD2.5 kits include an 8-pin-with-sensor cable",
    phantomVolts: true,
    oneDisplayOnly: true,
    notes: [
      "6-pin boards are NOT supported: no QHT, Q3, SMXII, SMXIR or SMXHT directly. Legacy 8-pin displays work on the standard cable; VMD2.5 needs the new cable (298100100).",
      "To keep a Cruisair 6-pin keypad on a DGLC you need the Micro Air EasyCruise adapter: it plugs into the Marine Air port, and the RJ11 6-pin Cruisair display cable plugs into it. Otherwise Dometic's 222000265 kit converts 6-pin or 8-pin cables to a VMD2.5.",
      "Elite C39 (Aug 2019), Smart Touch A28, Passport I/O B30, CapTouch 47 (Oct 2021), VMD2.5 v1 (Mar 2023). VMD2.5 is required for network and Zoning over N2K.",
      "Expansion card: both jumpers on for 12 V DC to Scheiber / legacy AirNet, off for NMEA 2000 (it brings its own 12 V); termination jumper at the end of the bus; dip switches set the protocol.",
      "Dec 2026 class deck: DGLC firmware 05.05.6. Only Dometic-approved techs update it: VMD2.6 on the CAN jack with an internet-type shielded CAT5 cable (a Marine Air 8-pin cable will not work), the Marine Service app (send Dometic the access form), unplug the existing display, connect the VMD2.6, app finds it, Update All.",
      "DGLC reset (different from the U-board): power ON at the breaker, unit OFF at the display, jumper the JP3 wires for a few seconds, remove the jumper. U-board reset is breaker off, unplug display, on 30 s, off, reconnect, on.",
      "Networking checks: with power off, 60 ohms or more between CANL and CANH; 12 V DC between ground and +12V on the NMEA side. A U-board network card (223100503) and a DGLC network board (223100513 / card 223110203) will NOT network together (as of Dec 2026); otherwise the boards match except for display types.",
      "SKUs: DGLC board 4471011964 (223100511), daughter board 9610007918 (223110203), board with daughter 4471014777 (223100513), N2K adapter 4471013445 (290342611), legacy-to-VMD cable kit 9610007496 (222000265). Compressor relay shorted test: power off, 0 ohms between COMP L1 and Power L1 = replace the board.",
      "CapTouch and SMXII phased out Q4 2025. Elite and Smart Touch stay cable-compatible; moving to VMD2.5 means a cable change.",
      "2025–2026: every GT and GTX ships on a DGLC (model suffix 'DGLC'), as do the AU air handlers. VMD2.6 (Oct 2026) plugs into the CAN jack and pairs over Bluetooth with the Dometic Marine Service app, which updates the display AND the board firmware in one go: unit off, power on, nothing unplugged until it finishes.",
    ],
    diagrams: [
      D("dglc-layout", "DGLC quick reference: jacks, jumpers, terminals"),
      D("dglc-connectors", "DGLC display connectors: MA display · temperature probe · VMD2.5"),
      D("dglc-displays", "DGLC compatible displays and minimum firmware; 6-pin not supported"),
      D("dglc-adapters", "Adapter kit 222000265: 6-pin to VMD, 8-pin to VMD, 8-pin with sensor"),
      D("dglc-expansion", "Network expansion card: jumpers, termination, Scheiber and N2K plugs"),
      D("dglc-notice", "Dec 2024 notice: DGLC boards, VMD2.5 and Zoning over N2K"),
    ],
    source: "DX controls class 3-25 (DGLC training), notices 2024-12-05 and 2025-06-30",
  },
  {
    id: "twlc",
    name: "TWLC (Tempered Water Logic Control) chiller board",
    short: "TWLC",
    maker: "Cruisair",
    years: "2001 – Jan 2023 (supplier closed; PLC retrofit kits since)",
    parts: ["TWLC chiller board (one per stage, MPE / multi-stage panels)", "TWLC display keypad (CXP cable, FN 308-A11)", "EPROM v40 763300034", "CNP network cables IN/OUT", "0-652 psi transducers (optional)", "PLC retrofit 263120365 / 263200017 / 263200018 + PGD1 display 263150145 + CXP10"],
    ports: [{ type: "rj11-6", label: "DISPLAY (6-pin, one keypad per board)" }, { type: "rj11-6", label: "NETWORK IN / OUT (6-conductor CNP, ring)" }, { type: "rj11-6", label: "SERIAL PORT (RJ12, PC / modem / Chiller Gateway)" }],
    compressorSwitch: "triac",
    switchLabel: "Board output triac → compressor contactor",
    switchNote: "Six triac outputs (4 A, 600 VAC) on the board pull in coils: compressor contactor, reversing valve, loop pump contactor/trigger, seawater pump contactor/trigger, immersion heater contactor, fault relay. The contactor carries the compressor, the board never does.",
    pumpOutput: "Loop pump and seawater pump outputs (contactor coil or PRP trigger); Auto or Continuous per pump in Parameter Settings",
    sensor: "ATP 3004D thermistors, 30 kΩ at 77 °F (same curve as Ranco): loop return, loop out (freeze), common loop supply, seawater in/out, immersion-heater loop. Flow switch, HP and LP switches, optional current and pressure transducers.",
    phantomVolts: true,
    oneDisplayOnly: true,
    kinds: ["chiller"],
    notes: [
      "One board per chiller stage, networked IN→OUT in a ring; both network LEDs lit on every board = ring OK. Keypad on board 1. Replace a board or EPROM → Chiller Staging → Initialize until it says Net OK and counts all the stages.",
      "EPROM versions 35–40 are not backward compatible with 31 and older: upgrade every board in the panel together (FN 288-I09). v35 brought the locked sustained shutdown ('call for service'), the refrigerant selector (R-22/407C/417 vs R-410A pressure limits), pump Auto/Continuous and user-setting save.",
      "Faults: HP opens or > 426 psi (574 psi on R-410A) → fault at once; LP opens or < 30 psi (60 psi R-410A) for 1 min cool / 5 min heat; flow switch open > 2 s; loop out ≤ 37 °F; seawater out ≤ 38 °F; loop ΔT ≥ 15 °F cool / 18 °F heat; seawater ΔT > 16 °F; low control volts < 170 V on 240. 3 repeated faults (5 for flow) = sustained shutdown F#; 3 sustained shutdowns in 48 h = 'call for service' lock-out.",
      "Lock-out unlock (MarineAC field note, not in L-2199): Parameter Settings → Staged Cooling = 59.8 → Staged Heating = 98.2 → Main Menu → Chiller On/Off → enable the chiller → Parameter Settings → Factory Setting → Enter → start the chiller. Pull Fault History (last 300) and fix the recurring fault first or it locks again.",
      "Display cable: use shielded CXP, not CNP, for the keypad (FN 308-A11, Jan 2011): EMI on long CNP runs gives garbage characters and phantom key presses. CNP stays for the board-to-board network.",
      "Save User Setting after changing parameters and leave the keypad alone for 30 s or the values are not stored. VAC Calibrate: set it to the measured control voltage on each board.",
      "Out of production Jan 2023 (notice 001-2023). Replacement = Dometic PLC: in-panel board on DIN rail 263120365, or a box with contactor 263200017 / VFD 263200018, plus PGD1 display and CXP10. PLC and TWLC stages on the same loop must be staged by return-temperature differential (52/54/56 °F …).",
    ],
    diagrams: [
      D("twlc-board-io", "TWLC chiller board inputs and outputs (L-2199 p25, drawing 'chillerboardio')"),
      D("twlc-board-layout", "TWLC board layout: terminals, DISPLAY, NETWORK IN/OUT, SERIAL PORT (notice 001-2023)"),
      D("twlc-panel-boards", "Five TWLC stage boards in a Marine Air MCW360 panel (shop photo, Wreckless)"),
      D("twlc-board-photo", "One TWLC stage board close-up: EPROM v40, terminal strips, display and network jacks"),
      D("twlc-network-1", "Single chiller: board, keypad, modem / PC (L-2199 p4)"),
      D("twlc-network-2-3", "Two and three chiller ring network (L-2199 p5)"),
      D("twlc-network-6", "Six chiller ring network, keypad per board (L-2199 p7)"),
      D("twlc-monitoring", "Local and remote monitoring: serial port, RJ12 adapters, modem, Chiller Gateway (L-2199 p9)"),
      D("twlc-faults-table", "System faults: trip points and auto-resume values (L-2199 p22)"),
      D("twlc-troubleshoot-1", "Fault message → probable cause → procedure, part 1 (L-2199 p23)"),
      D("twlc-troubleshoot-2", "Loss of network and EPROM errors (L-2199 p24)"),
      D("twlc-fn288-software", "FN 288-I09: software versions 35–40, locked sustained shutdown, refrigerant selector"),
      D("twlc-fn288-software-2", "FN 288-I09 page 2: EPROM upgrade rules, transducer change, Chiller Gateway"),
      D("twlc-fn308-cables", "FN 308-A11: CXP cable for the display, CNP for the network"),
      D("twlc-fn308-cxp-table", "FN 308-A11: CXP cable part numbers"),
      D("twlc-oop-notice", "Notice 001-2023: TWLC out of production, PLC replacement kits"),
      D("twlc-plc-retrofit", "PLC retrofit drawing 293601649: TWLC wires onto the new PLC terminals"),
      D("twlc-plc-inpanel", "In-panel PLC replacement 263120365 on the DIN rail"),
      D("twlc-plc-contactor-box", "PLC contactor box 263200017 wiring (MPLC-XC 338248)"),
      D("mcw-multistage-box", "Marine Air multi-stage chiller electrical box and staging wiring (lit book L-2133)"),
    ],
    source: "Cruisair TWLC manual L-2199 (rev 2010-11-04), FN 288-I09, FN 308-A11, notice 001-2023, ATP 3004D chart, MarineAC field note, shop photos 2026",
  },
  {
    id: "idea",
    name: "Condaria IDEA — MBS7-10 master / ABS7-10 slave board",
    short: "IDEA MBS/ABS",
    maker: "Condaria",
    years: "MBS6 2011 · MBS7/TBS7 2018 · MBS8/TBS8 (Dometic Italy)",
    parts: ["MBS7-10 master board (~$965–1,065 in our history)", "ABS7-10 slave board (confirmed by Mr. Moore)", "TBS7 / IDEA touchscreen"],
    ports: [{ type: "idea-bus", label: "IDEA display bus" }],
    compressorSwitch: "onboard-relay",
    switchNote: "Fan-coil controller: the MBS7-10 master board switches fan speeds, the water valve and the electric heater and talks to the IDEA touchscreen; the ABS7-10 is the slave board for a second fan coil / heater, with its own thermal safety sensors (the SE4 / PE4 alarms point at the slave).",
    pumpOutput: "n/a — fan coil on a chilled-water loop",
    sensor: "Water sensor on the master board, air sensor in the display, heater safety sensors on master and slave",
    phantomVolts: false,
    oneDisplayOnly: true,
    notes: [
      "Alarm codes: PE2 water sensor on the master board; PE4 heater safety sensor on the slave; SE2 / SE4 heater or slave board over temperature (65 °C internal). Reset alarms through P24.",
      "Parameters P02–P24 set hot-water heating, auto change-over by water temperature (P05/P07/P08), fan min/max calibration, sensor offsets.",
      "'The main board does not switch over': use the display to change speed with the box open; no click = board.",
      "Replacement boards come from Dometic Italy; lead time is the issue (quote notes in our calendar).",
    ],
    diagrams: [
      D("idea-board", "IDEA board and touchscreen (manual MBS8/TBS8)"),
      D("idea-wiring-1", "IDEA wiring diagram, sheet 1"),
      D("idea-wiring-2", "IDEA wiring diagram, sheet 2"),
      D("idea-troubleshoot", "IDEA troubleshooting table (MBS7/TBS7 manual p43)"),
    ],
    source: "Condaria IDEA use and maintenance manual (MBS8/TBS8, MBS7/TBS7 sections)",
  },
];

const FW_PASSPORT = { HPF: "HPF", LPF: "LPF", LAC: "LAC", ASF: "ASF", FIL: "FIL", PLF: "PLF" } as const;
const FW_SMX = { HPF: "HI PS", LPF: "LO PS", LAC: "LO AC", ASF: "---", FIL: "FIL", PLF: "HI PS" } as const;
const FW_Q = { HPF: "HI → PS", LPF: "LO → PS", LAC: "LO → AC", ASF: "IS/ --", FIL: "Ar/FL", PLF: "HI → PS" } as const;
const FW_TOUCH = { HPF: "High pressure fault", LPF: "Low pressure fault", LAC: "Low AC voltage", ASF: "Air sensor fault", FIL: "Filter service", PLF: "Pump / water temp" } as const;
const FW_IDEA = { HPF: "SE2", LPF: "SE4", LAC: "--", ASF: "PE2", FIL: "--", PLF: "PE4" } as const;
const FW_TWLC = { HPF: "High Discharge Pres", LPF: "Low Suction Pres", LAC: "Low AC Voltage", ASF: "Loop Return Probe", FIL: "Loop TD Max Limit", PLF: "Flow Switch Open" } as const;

export const KEYPADS: readonly Keypad[] = [
  { id: "smx2", photo: "/training/keypads/smx2.jpg", name: "SMXII keypad/display", maker: "Cruisair", years: "to 2025 (phased out Q4 2025)", connector: "rj11-6", style: "smx2", buttons: ["POWER", "MODE", "UP", "DOWN", "FAN"],
    faultWords: FW_SMX, nativeBoards: ["a288", "unity"], quirks: [],
    notes: ["Six-pin connection, the last 6-pin display Dometic sold. New controls do not support it; adapter plates and harnesses move you to VMD2.5.", "Programmer's guide: factory memory reset, fan speeds, set point, auxiliary heat."],
    diagrams: [D("smx-family", "Cruisair SMX family"), D("smxht-guide", "SMX programmer's guide and fault codes")], source: "Phase-out notice 2025-06-30, DX controls class 3-25" },
  { id: "smxir", photo: "/training/keypads/smxir.jpg", name: "SMXir keypad/display", maker: "Cruisair", years: "1999 – present (3 vendors)", connector: "rj11-6", style: "smxir", buttons: ["POWER", "MODE", "UP", "DOWN", "FAN"],
    faultWords: FW_SMX, nativeBoards: ["a288", "unity"],
    quirks: [{ boards: ["unity"], effect: "nocomms", text: "Carduff-built SMXir (2002–2005, PTC number beside the phone jack) may not communicate with a U-board until the CXP cable is modified (blue wire soldered to the drain). Etratech (2004–2012) and Micro Air (2012+) keypads work." }],
    notes: ["Three vendors: Carduff (1999–2005, PTC # by the jack), Etratech (2004–2012, white sticker under the jack), Micro Air (2012+, PCB # on top). Our history: about $145 each.", "Infra-red remote capable. 'Buttons not responding' is a common call."],
    diagrams: [D("smxir-vendors", "SMXir keypads by vendor"), D("smxir-cxp-mod", "CXP cable modification for Carduff keypads on a U-board")], source: "SMXIR Keypads note 2016-02-18" },
  { id: "smxht", photo: "/training/keypads/smxht.jpg", name: "SMXht keypad/display", maker: "Cruisair", years: "obsolete", connector: "rj11-6", style: "smxht", buttons: ["POWER", "MODE", "TEMP ▲", "TEMP ▼", "FAN"],
    faultWords: FW_SMX, nativeBoards: ["a288", "unity"], quirks: [],
    notes: ["LCD keypad for DX: fault codes LO/AC (low voltage), HI/PS (head above 405 psi), LO/PS (below 30 psi), LO/PS* (low pressure over 30 seconds).", "Programming: hold POWER and FAN together; factory memory reset in the programmer's guide. About $344 in our history."],
    diagrams: [D("smxht-guide", "SMXht programmer's guide: fault code table"), D("smx-family", "Cruisair SMX family")], source: "DX controls class 3-25 (SMXht programmer's guide)" },
  { id: "q3", photo: "/training/keypads/q3.jpg", name: "Q3 electronic control", maker: "Cruisair", years: "2007 – 2019", connector: "rj11-6", style: "q3", buttons: ["MODE", "−", "+", "FAN"],
    faultWords: FW_Q, nativeBoards: ["qlogic", "unity"], quirks: [],
    notes: ["Surface mount, 1 in hole for the RJ12 connector, CXP 6-pin cable. Only works with the Q-Logic board and the U-board.", "Green LED dual seven-segment display defaults to inside temperature; top-left dot lit = compressor running."],
    diagrams: [D("q3-display", "Q-3 display features"), D("qlogic-faults", "Q3 / Qht fault and error codes")], source: "DX controls class 3-25" },
  { id: "qht", photo: "/training/keypads/qht.jpg", name: "SMXqht (Qht) keypad/display", maker: "Cruisair", years: "2007 – 2019", connector: "rj11-6", style: "qht", buttons: ["POWER", "MODE", "TEMP ▲", "TEMP ▼", "FAN"],
    faultWords: FW_Q, nativeBoards: ["qlogic", "unity"], quirks: [],
    notes: ["Flush mount, Vimar or Gewiss bezels. Sticker 'Compatible with Q-Logic only' because it looks exactly like an SMXht and only talks Q-Logic / U-board.", "Fault codes flash on the display: HI then PS (head pressure), LO then PS (suction), LO then AC (voltage); IS/-- is a bad inside sensor, Ar/FL filter reminder, LC lock."],
    diagrams: [D("qht-displays", "Qht and Qht Eikon displays"), D("qlogic-faults", "Q3 / Qht fault and error codes")], source: "DX controls class 3-25" },
  { id: "qht-eikon", photo: "/training/keypads/qht-eikon.jpg", name: "SMXqht Eikon (Vimar Eikon bezel)", maker: "Cruisair", years: "2007 – 2019", connector: "rj11-6", style: "qht", buttons: ["POWER", "MODE", "TEMP ▲", "TEMP ▼", "FAN"],
    faultWords: FW_Q, nativeBoards: ["qlogic", "unity"], quirks: [],
    notes: ["Same electronics as the Qht in the Vimar Eikon frame; the Eikon version does not carry the sticker or data plate on the back. Stainless bezel ~$99, control ~$350 in our history."],
    diagrams: [D("qht-displays", "Qht Eikon display")], source: "DX controls class 3-25, calendar" },
  { id: "passport", photo: "/training/keypads/passport.jpg", name: "Passport (original) display", maker: "Marine Air", years: "1990 – 1996 (obsolete)", connector: "rj45-8", style: "passport", buttons: ["POWER", "FAN", "DOWN", "UP"],
    faultWords: FW_PASSPORT, nativeBoards: [], quirks: [{ boards: ["a288", "qlogic", "passportio", "unity", "dglc", "idea"], effect: "nocomms", text: "The original Passport only talks to its own Passport board (push-on spade terminals). It will not run a modern board." }],
    notes: ["'Marine Air Systems' on the bottom with a small penguin; four soft-touch buttons with universal logos. Board: push-on spade terminals. Also called ECU Passport / Cabin Mate control / Passport 1."],
    diagrams: [D("passport2-retrofit", "FN 179-J2: Passport II retrofit kits (MCP, ECU Passport, ECU)")], source: "DX controls class 3-25, FN 179-J2" },
  { id: "passport2", photo: "/training/keypads/passport2.jpg", name: "Passport II display", maker: "Marine Air", years: "1996 – 2010 (obsolete)", connector: "rj45-8", style: "passport2", buttons: ["POWER", "FAN", "DOWN", "UP"],
    faultWords: FW_PASSPORT, nativeBoards: [], quirks: [{ boards: ["a288", "qlogic", "passportio", "unity", "dglc", "idea"], effect: "nocomms", text: "Passport II runs on the Passport II board (screw-on connections) only. Replacement today is a Passport I/O or Elite retrofit." }],
    notes: ["Identical to Passport except there is no penguin. Program chart U-1…U-15 (fan speed limits, time delay, sensor calibration, de-icing).", "CMP / CSP / VRP / VHP 24K / VCP / CMCP / AH Passport units."],
    diagrams: [D("passport2-retrofit", "Passport II retrofit kits")], source: "DX controls class 3-25" },
  { id: "passportio", photo: "/training/keypads/passportio.jpg", photoOld: "/training/keypads/passportio-legacy.jpg", name: "Passport I/O display", maker: "Marine Air", years: "2003 – present (compact 2008+)", connector: "rj45-8", style: "passportio", buttons: ["POWER", "FAN", "DOWN", "UP"],
    faultWords: FW_PASSPORT, nativeBoards: ["passportio", "unity", "dglc"],
    quirks: [{ boards: ["unity", "dglc"], effect: "nocomms", text: "Older Passport I/O displays will not function with newer Unity / DGLC boards (and vice versa): '---' or '888'. DGLC needs display firmware B30." }],
    notes: ["Displays are 5 V AC. Legacy = big penguin facing left; compact = no penguin.", "Program mode: from Off, hold Power until 'P'. P-1 mode (stuck in heat = P-1 at 2), P-16 SC/SP blower, P-3 to 40 if one fan speed.", "Factory reset: breaker off, hold all 4 buttons, breaker on, release at 888.", "Temperature way off: cut the Bimini jumper JP5, try another cable, add a remote sensor."],
    diagrams: [D("passportio-display", "Passport I/O display legend"), D("passportio-program", "Program chart"), D("passportio-faults", "Fault codes and special button functions"), D("passportio-comms", "'---' / '888' troubleshooting"), D("ma-cable-pinout", "Marine Air 8-pin display and communication cable pinouts")], source: "DX controls class 3-25" },
  { id: "elite", photo: "/training/keypads/elite.jpg", photoOld: "/training/keypads/elite-b.jpg", name: "Elite display", maker: "Dometic", years: "A 2003–08 · B 2008–18 · C 2018–present", connector: "rj45-8", style: "elite", buttons: ["POWER", "UP", "DOWN", "FAN", "MODE"],
    faultWords: FW_PASSPORT, nativeBoards: ["passportio", "unity", "dglc"],
    quirks: [{ boards: ["unity", "dglc"], effect: "nocomms", text: "Elite software A14 and older, and A15, will not work with a Unity board. DGLC wants C39 (Aug 2019) or newer." }, { boards: ["unity"], effect: "cycling", text: "FN 330-I16: Elite on a U-board (sw 29 or earlier, DX units shipped Jun 2015–Sep 2016) can cycle the compressor rapidly and trip breakers; Dometic replaced the displays." }],
    notes: ["Five buttons, no penguin. Lock = press UP, DOWN and FAN together (LC / UL). Factory reset: breaker off, hold the two outside buttons, breaker on.", "Fan won't shut off: P-14 to SP; hold FAN 5 s to toggle CYC/con. P25 auto fan differential, P26 supply-air high limit (electric heat).", "C31 software bug: in auto it won't switch cool to heat without power-cycling the display. Fault codes ASF, FIL, HPF, LAC, LPF, PLF."],
    diagrams: [D("elite-display", "Elite display legend"), D("elite-program", "Elite program chart"), D("elite-faults", "Elite fault codes and tips"), D("elite-connect", "Elite display connection (manual L-2230)"), D("elite-dx-wiring-1", "Elite DX wiring diagram (manual L-2230)"), D("elite-cw-wiring", "Elite chilled-water air handler wiring (L-2229)"), D("elite-unity-fn", "FN 330-I16 Elite with U-board")], source: "DX controls class 3-25, Elite manuals L-2229 / L-2230, FN 330-I16" },
  { id: "smarttouch", photo: "/training/keypads/smarttouch.jpg", name: "Smart Touch cabin control", maker: "Dometic", years: "2017 – present", connector: "rj45-8", style: "smarttouch", buttons: ["touch"],
    faultWords: FW_TOUCH, nativeBoards: ["passportio", "unity", "dglc"], quirks: [{ boards: ["dglc"], effect: "nocomms", text: "DGLC needs Smart Touch A28 (Aug 2019) or newer." }],
    notes: ["Touch-activated thermostat for Marine Air and Cruisair products; retrofits any Passport I/O board. Clear-text faults, fault history, system status screen, QR code to the manual, CAN bus networking.", "Black display with logo only since 2017 (FTK 2017-04-28). Idle screen can show the boat name or a logo."],
    diagrams: [D("controls-overview", "Digital cabin controls overview: Passport I/O, Elite, CapTouch, Smart Touch")], source: "DX controls class 3-25, FTK 2017-04-28" },
  { id: "captouch", photo: "/training/keypads/captouch.jpg", name: "CapTouch display", maker: "Dometic", years: "~2018 – Q4 2025 (phased out)", connector: "rj45-8", style: "captouch", buttons: ["touch"],
    faultWords: FW_TOUCH, nativeBoards: ["passportio", "unity", "dglc"], quirks: [{ boards: ["dglc"], effect: "nocomms", text: "DGLC needs CapTouch version 47 (Oct 2021) or newer." }],
    notes: ["Capacitive-touch display on the 8-pin cable. Discontinued 2025; move to VMD2.5 (cable change) or Elite / Smart Touch (same cable).", "Oct 2025 software bug notice on file (CapTouch Software Bug)."],
    diagrams: [D("captouch-connect", "CapTouch connection (manual L5119)"), D("captouch-dx-wiring", "CapTouch DX wiring diagram"), D("captouch-cw-wiring", "CapTouch chilled-water wiring diagram")], source: "CapTouch manual L5119, phase-out notice 2025-06-30" },
  { id: "vmd", photo: "/training/keypads/vmd.jpg", name: "VMD2.5 display", maker: "Dometic", years: "Mar 2023 – present", connector: "rj45-8", style: "vmd", buttons: ["touch"],
    faultWords: FW_TOUCH, nativeBoards: ["dglc"], quirks: [{ boards: ["passportio", "unity"], effect: "nocomms", text: "VMD2.5 is built for the DGLC board and its own cable (298100100). It is not a drop-in on a Passport I/O or U-board." }],
    notes: ["Touch screen, ECO mode, scheduling, detailed status screens. Required for network / Zoning over N2K.", "Part 222000267. Converting from a legacy control uses the 222000265 cable kit (6-pin to VMD, 8-pin to VMD, 8-pin with sensor)."],
    diagrams: [D("vmd-connect", "VMD2.5 connection"), D("vmd-wiring", "VMD2.5 wiring"), D("dglc-adapters", "Legacy to VMD cable kit 222000265")], source: "VMD 2.5 manual, DGLC notice 2024-12-05" },
  { id: "vmd26", photo: "/training/keypads/vmd26.jpg", name: "VMD2.6 display (Service App)", maker: "Dometic", years: "Oct 2026 – present", connector: "rj45-8", style: "vmd", buttons: ["touch"],
    faultWords: { HPF: "High Discharge Pressure", LPF: "Low Suction Pressure", LAC: "AC Low Voltage", ASF: "Return Air Sensor Failure", FIL: "Filter", PLF: "Low Suction Pressure" }, nativeBoards: ["dglc"],
    quirks: [{ boards: ["passportio", "unity"], effect: "nocomms", text: "VMD2.6 is for GVTX-series and DGLC units (GTX, GT, AU) only. It plugs into the CAN jack with a shielded CAT-6 RJ45 cable; a legacy MA or CA cable needs the adapter kit, and it is not a drop-in on a Passport I/O or U-board." }],
    notes: [
      "2.4 in touch LCD, part 9630002167, 12 V from the board, 75 ft max cable. Fits the VMD2.5 cutout (1.81 × 2.9 in), Vimar Eikon and Eikon Evo bezels. A 25 ft cable ships with GVTX units; everything else buys the cable.",
      "Bluetooth to the Dometic Marine Service app (App Store / Play, dealer login): updates display + control firmware, commissioning data, performance logs. Do not run the unit, pull power or unplug a cable during an update.",
      "Parameters techs touch: Set Point Differential 1–3 °F (default 1), Staging Delay 5–135 s (default 15, stagger multiple units by 5 s), Low Voltage Monitor 75–240 V (off by default), Pump Operate Mode continuous / cycled, Aux Electric Heat (replaces reverse cycle, not supplementary), Filter Hours, Memorize / Recall / Recall Defaults. GVTX only: Eco and Quiet modes, discharge / suction pressure offsets ±47 psi.",
      "Troubleshoot menu: Fault History (only a tech can reset it) and System Status, which shows Limit Mode when the unit is slowing itself for high seawater temp or load; a Limit Mode alarm posts after an hour.",
      "Clear-text faults: High Discharge Pressure, Low Suction Pressure, Compressor Start Failure, Low Superheat, Low Suction Temperature, Clock Board, AC Low / High Voltage, Communication Loss (add a ferrite, keep the cable away from power wires), Overcurrent, High VFD Temperature (clear the heatsink airflow), Fan Fault, Low Refrigerant, Return Air / Suction Temp Sensor, Discharge Pressure Transducer.",
      "Networking (NMEA 2000 / CAN digital switching) needs the DGLC network daughter board; GVTX has it standard. Up to 64 zone/areas: units in a zone share set point, mode and power, and the shown return air is the median. Auto Instance on by default; duplicate instance numbers = comm errors.",
      "Lock Setting puts a 4-digit PIN on System, Parameter and Scheduler. Screen can show the logo, a plain temperature or black; the button-cell battery keeps the clock.",
      "Dec 2026 class deck: Technician Menu PIN 1332. Humidity readout not available yet. Not compatible with U-boards. Also the display for Dometic's coming DCWC chiller board. Full parameter list adds DX/CW Mode, Low Pressure Detection, Cool Only, De-Icing Cycle, Sea Water Low / High Temp, Fan Motor Type, Reverse Fan Speed in Heat, OAT and Water Supply offsets, Dehumid min/max, Voltage Offset, Supply Air Temp Limit, NMEA2000 Enable.",
      "Cable pinout is the same eight colors as the Marine Air 8-pin cable (ground, orange, blue, brown, green, red, white, black) but it is a shielded CAT5 'internet' cable: the Marine Air cable will not carry it. The class calls VMD2.6 + internet cable and Smart Touch + Marine Air cable the two must-have troubleshooting tools.",
    ],
    diagrams: [D("vmd-connect", "VMD2.5 / 2.6 connection (same cutout and CAN jack)"), D("dglc-adapters", "Legacy to VMD cable kit 222000265")], source: "Dometic VMD2.6 IOM 4445105349 MARINE24 2026-10 + VMD 2.6 leaflet + DX Electrical Overview & Troubleshooting class deck Dec 2026 (NAS)" },
  { id: "smarttouch-eikon", photo: "/training/keypads/smarttouch-eikon.jpg", name: "Smart Touch Eikon cabin control", maker: "Dometic", years: "2025 – present (Vimar Eikon frame)", connector: "rj45-8", style: "smarttouch", buttons: ["touch"],
    faultWords: FW_TOUCH, nativeBoards: ["passportio", "unity", "dglc"], quirks: [{ boards: ["dglc"], effect: "nocomms", text: "DGLC needs Smart Touch firmware A28 or newer; the Eikon version ships A29+." }],
    notes: [
      "Same Smart Touch electronics in the Vimar Eikon bezel (SKU 9600003187, 109 × 73 × 35 mm): icon-and-menu interface, personalized home screen, interactive start-up / troubleshooting / help screens. 2025 IOM: 22 programmable parameters, DX and chilled-water modes (CW needs the water-inlet sensor), dehumidification mode, de-icing, CAN-bus, no battery to lose settings.",
      "Failsafe levels: firmware A29 and newer has two (Faults Not Detected, which auto-reverts to full detection after 5 min for a fresh start-up, and Faults Detected and Displayed with Lockout). Lockout comes after four consecutive HP, LP or high-condenser-water faults; clear it with the power icon off then on.",
      "Low Voltage Monitor (off by default): 95–120 V on a 115 V supply, 195–240 V on 230 V. Below the setting it shows LO AC and will not start the compressor; five minutes below it while running shuts the unit down until the voltage comes back.",
      "Troubleshooting from the 2025 manual: '999' or '---' = display-cable contact or an incompatible board (older boards vs newer displays and the reverse); factory reset = power off, unplug display, power on 20 s, off, plug in, on (parameters go back to default). Temperature off by more than 50 °F = JP5 jumper for the sensor type (RJ11 4-pin 3K vs RJ12 6-pin 10K), under 50 °F = calibration parameter 4.",
      "Optional sensors: outside air, inside air, room temp / RH combo, seawater low-limit (DX), pump sentry water sensor (DX), water inlet (required for CW). Display and sensor cables max 75 ft.",
    ],
    diagrams: [D("controls-overview", "Digital cabin controls overview: Passport I/O, Elite, CapTouch, Smart Touch")], source: "Dometic Smart Touch IOM 4445104356 GLOBAL24 2025-02 + Smart Touch leaflet + dometic.com Eikon listing (NAS: Manuals/Dometic website Dec 2026)" },
  { id: "idea", photo: "/training/diagrams/idea-board.jpg", name: "IDEA touchscreen (TBS7/TBS8)", maker: "Condaria", years: "2018 – present", connector: "idea-bus", style: "idea", buttons: ["touch"],
    faultWords: FW_IDEA, nativeBoards: ["idea"], quirks: [],
    notes: ["Condaria fan-coil touchscreen on its own bus; only the IDEA master board speaks to it. Parameters P02–P24; alarms PE2/PE4/SE2/SE4."],
    diagrams: [D("idea-board", "IDEA board and touchscreen"), D("idea-troubleshoot", "IDEA troubleshooting")], source: "Condaria IDEA manual" },
  { id: "twlc", photo: "/training/keypads/twlc.jpg", name: "TWLC display keypad", maker: "Cruisair", years: "2001 – 2023 (chiller panels; also Marine Air / Dometic MCW, SCG, MTC, TWC panels)", connector: "rj11-6", style: "twlc", buttons: ["UP", "DOWN", "ENTER", "BACK"], kinds: ["chiller"],
    faultWords: FW_TWLC, nativeBoards: ["twlc"], quirks: [],
    notes: ["Four-line LCD, COOL / HEAT / FAULT lights and a buzzer. Default screen: C1 C2 … (compressors on; D# disabled, F# sustained shutdown, H# heater), mode, Loop Supply, Loop Return. Any button → Main Menu.", "Main Menu: Off · Cool · Heat · Aux Heat · RevCyc/Heaters · Chiller On/Off · Chiller Status · Parameter Setting · Chiller Staging · Fault Log · Fault History · Output Status · Input/Output Log · Refrigerant Gas. Enter selects / saves, Back backs out, Enter on a fault clears it.", "One keypad per board; several keypads on a ring each work independently. Plugs into the DISPLAY jack with a CXP (shielded) cable. An SMX keypad fits the jack but will never talk to a TWLC."],
    diagrams: [D("twlc-keypad", "Display keypad features and lights (L-2199 p3)"), D("twlc-menu-flow", "Display keypad menu flow (L-2199 p10)"), D("twlc-menu-logs", "Chiller Status, Fault Log and Input/Output Log explained (L-2199 p12)"), D("twlc-menu-staging", "Chiller Staging, default screen codes C# D# F# (L-2199 p13)"), D("twlc-menu-params", "Parameter Settings and Chiller On/Off 'call for service' (L-2199 p14)"), D("twlc-unlock-sheet", "Laminated unlock sheet on the panel door (shop photo)"), D("twlc-panel-door", "TWLC keypad on the door of a 5-stage MCW360 panel (shop photo)")],
    source: "Cruisair TWLC manual L-2199, MarineAC field note, shop photos 2026" },
];

export const ADAPTERS: readonly Adapter[] = [
  { id: "easycruise", name: "Micro Air EasyCruise adapter", from: "rj11-6", to: "rj45-8", boards: ["dglc"], note: "Plugs into the Marine Air 8-pin port on a DGLC; the Cruisair RJ11 6-pin display cable plugs into it, and the keypad runs the unit. About $325 in our history." },
  { id: "vmdkit", name: "Dometic 222000265 legacy-to-VMD cable kit", from: "rj11-6", to: "rj45-8", boards: ["dglc"], note: "Keeps the existing 6-pin or 8-pin cable in the wall and ends it at a VMD2.5 or VMD2.6 display (not at the old keypad). The 2.6 manual calls these the legacy MA / CA adapter kits." },
  { id: "cxpmod", name: "CXP cable modification (Carduff SMXir)", from: "rj11-6", to: "rj11-6", boards: ["unity"], note: "Strip the CXP cable, solder the blue wire to the bare drain wire, tape it. Makes a 2002–2005 Carduff SMXir talk to a U-board." },
];

export const PUMP_RELAYS: readonly PumpRelay[] = [
  { id: "prp", name: "Marine Air 2PRP / 2-6PRP pump relay panel", maker: "Marine Air", switching: "triac", stations: "2 or 6 trigger pairs (A/B)", maxAmps: "20 A pump circuit",
    notes: ["115/230 VAC dual voltage behind a 275 V MOV. Trigger inputs paired into three opto-isolators; the pump runs when any A-B pair sees unit pump voltage.", "Older style: large triac on the back of the board, bolted to the box. Updated version: a relay replaces the triac. POWER and PUMP LEDs on the board.", "Pump runs continuously: power off, ohm AC L1 to PMP L1; zero ohms = shorted triac. Pump won't run: POWER LED? then jumper AC L1/L2 to an unused A-B pair; PUMP LED on but no output = board.", "Installing a new relay board in an old box: the triac mount MUST come out or it shorts the new board.", "Parts: 2–6PRP 224110050, replacement board 224110091, sticker/diagram 332236."],
    diagrams: [D("prp-wiring-diagram", "2PRP & 2-6PRP wiring diagram and sticker 332236"), D("prp-old-triac", "Older PRP with the large triac"), D("prp-new-relay", "Updated pump relay board, relay replaces the triac"), D("prp-wiring", "Wiring connections: units 1A-1B, AC L1-L2, PMP L1-L2"), D("prp-failure", "In case of failure: what to measure"), D("prp-6-troubleshoot", "Pump won't run / won't stop checklist"), D("prp-bypass", "Bypassing the PRP with a pair of jumpers"), D("prp-triac-mount", "Remove the old triac mount before fitting a new board")],
    source: "DX controls class 3-25 (PRP section), drawing 332236 rev L" },
  { id: "microair", name: "Micro Air 2 / 6 station pump relay", maker: "Micro Air", switching: "relay", stations: "2 or 6 isolated trigger inputs", maxAmps: "18 A continuous, 35 A peak",
    notes: ["Electrically isolated inputs, 90–240 VAC line and trigger. POWER and PUMP LEDs. ASY-110-X01 two-station / ASY-111-X01 six-station with enclosure; SUB-111 board only.", "Pumps beyond 18 A or three-phase: use an external contactor and cut JMP1.", "Mount only on the four corner holes; extra standoffs in an old enclosure short the board and void the warranty."],
    diagrams: [D("microair-pump-relay", "Micro Air two and six station pump relay spec sheet and typical wiring")],
    source: "Micro Air pump relay spec sheet rev 1.02" },
  { id: "pr3x", name: "Cruisair PR3X-2 / PR3X-3 pump relay", maker: "Cruisair", switching: "solid-state", stations: "2 or 3 pre-installed triggers (115 or 230 V control)", maxAmps: "25 A breaker",
    notes: ["Ordered with two or three triggers matched to the control voltage; PR3X-2 can be upgraded to three in the field. Controls 115 or 230 V pumps. Ignition protected.", "Inside the box (lid diagram P-507, 12/1/99): plug-in trigger modules, BLK/WHT pair = 115 V trigger, RED/BLK pair = 230 V trigger, space for a third; one relay; LINE and PUMP terminal blocks and a ground stud. Unit voltage and trigger voltage must match, and the pump voltage must match the box supply.", "One trigger per condensing unit, driven by that unit's pump output. A trigger module of the wrong voltage is the classic 'pump never runs for that cabin'."],
    diagrams: [D("pr3x-box", "Cruisair PR3X relay box: lid wiring diagram P-507 and the trigger modules, relay, LINE / PUMP blocks (photo from Mr. Moore)")], source: "Cruisair lit book LB01-2015 L-0373, PR3X box photo 2026-11-10" },
  { id: "pr8x", name: "Cruisair PR8X pump relay", maker: "Cruisair", switching: "solid-state", stations: "up to 8 triggers, ordered separately (115 and 230 V triggers can mix)", maxAmps: "25 A breaker, 15 A fuse on the pump circuit",
    notes: ["Solid-state relay for up to eight systems; trigger circuits matched to each unit's control voltage are added at installation. Ignition protected.", "The 15 A pump fuse is the first thing to check when nothing runs the pump. Part 724200019."],
    diagrams: [], source: "Cruisair lit book LB01-2015 L-0373, Dometic parts guide" },
  { id: "pr4d", name: "Cruisair PR4D pump relay (3-phase pumps)", maker: "Cruisair", switching: "relay", stations: "up to 4 triggers", maxAmps: "230 V 3-phase pump contactor",
    notes: ["Used to control 230 V three-phase pumps; four trigger circuits ordered separately."],
    diagrams: [], source: "Cruisair lit book LB01-2015 L-0373" },
];

export interface ConnectionResult {
  status: "ok" | "nofit" | "adapter" | "nocomms" | "cycling";
  headline: string;
  detail: string;
  /** Adapter ids that would make it work */
  fixes: string[];
}

export type Vintage = "current" | "old";

/**
 * @param vintage "old" = the keypad is an early-firmware / early-vendor unit (Elite A14/A15, early Passport I/O, Carduff SMXir…)
 */
export function checkConnection(board: Board, keypad: Keypad, adapterId: string | null, vintage: Vintage = "current"): ConnectionResult {
  const adapter = ADAPTERS.find((a) => a.id === adapterId) ?? null;
  const portTypes = board.ports.map((p) => p.type);
  const direct = portTypes.includes(keypad.connector);
  const viaAdapter = adapter && adapter.from === keypad.connector && portTypes.includes(adapter.to) && (adapter.boards.length === 0 || adapter.boards.includes(board.id));
  if (!direct && !viaAdapter) {
    const fixes = ADAPTERS.filter((a) => a.from === keypad.connector && portTypes.includes(a.to) && (a.boards.length === 0 || a.boards.includes(board.id))).map((a) => a.id);
    const plug = keypad.connector === "rj11-6" ? "6-pin RJ11" : keypad.connector === "rj45-8" ? "8-pin RJ45" : "IDEA bus";
    const jack = portTypes.includes("rj45-8") ? "8-pin RJ45" : portTypes.includes("rj11-6") ? "6-pin RJ11" : "IDEA bus";
    return { status: "nofit", headline: `${plug} plug, ${jack} jack: it doesn't go in`, detail: fixes.length ? `A ${plug} cable will not seat in the ${board.short}'s ${jack} port. ${ADAPTERS.find((a) => a.id === fixes[0])?.note ?? ""}` : `A ${plug} cable will not seat in the ${board.short}'s ${jack} port, and there is no adapter for this pair. Change the keypad or the board.`, fixes };
  }
  if (keypad.nativeBoards.length && !keypad.nativeBoards.includes(board.id) && !viaAdapter) {
    return { status: "nocomms", headline: "Plugs in, no communication", detail: `${keypad.name} seats in the ${board.short} jack but the two don't speak the same protocol: display blank or '---'. It is built for ${keypad.nativeBoards.map((b) => BOARDS.find((x) => x.id === b)?.short ?? b).join(", ")}.`, fixes: [] };
  }
  const quirk = keypad.quirks.find((q) => q.boards.includes(board.id));
  const hardQuirk = quirk && (vintage === "old" || keypad.nativeBoards.length === 0 || keypad.id === "vmd");
  if (quirk && hardQuirk && !(viaAdapter && adapter?.id === "cxpmod")) {
    return quirk.effect === "cycling"
      ? { status: "cycling", headline: "Runs, but watch the compressor", detail: quirk.text, fixes: [] }
      : { status: "nocomms", headline: "Plugs in, may not communicate", detail: quirk.text, fixes: ADAPTERS.filter((a) => a.boards.includes(board.id) && a.from === keypad.connector && a.to === keypad.connector).map((a) => a.id) };
  }
  if (viaAdapter) return { status: "adapter", headline: `Works through the ${adapter!.name}`, detail: adapter!.note, fixes: [] };
  const heads = quirk ? ` Watch for: ${quirk.text}` : "";
  return { status: "ok", headline: "Plugs in and communicates", detail: `${keypad.name} on the ${board.short} ${board.ports.find((p) => p.type === keypad.connector)?.label ?? "display"} jack.${heads}`, fixes: [] };
}

export const findBoard = (id: string | null | undefined): Board | undefined => BOARDS.find((b) => b.id === id);
export const findKeypad = (id: string | null | undefined): Keypad | undefined => KEYPADS.find((k) => k.id === id);
export const findPumpRelay = (id: string | null | undefined): PumpRelay | undefined => PUMP_RELAYS.find((p) => p.id === id);

/** Boards / keypads that belong on this kind of unit. */
export const boardsFor = (kind: UnitKind): Board[] => BOARDS.filter((b) => (b.kinds ? b.kinds.includes(kind) : true));
export const keypadsFor = (kind: UnitKind): Keypad[] => KEYPADS.filter((k) => (k.kinds ? k.kinds.includes(kind) : true));

/** A sensible default control box for a catalog unit (`controls` = the unit's listed control systems). */
export function defaultControls(brand: string, kind: string, controls: readonly string[] = []): { board: string; keypad: string } {
  if (brand === "Condaria / SeaStar" || controls.some((c) => /IDEA/i.test(c))) return { board: "idea", keypad: "idea" };
  if (controls.some((c) => /VMD 2\.6/i.test(c))) return { board: "dglc", keypad: "vmd26" };
  if (kind === "chiller" && (controls.some((c) => /TWLC/i.test(c)) || brand === "Cruisair")) return { board: "twlc", keypad: "twlc" };
  if (brand === "Cruisair") return { board: "a288", keypad: "smxir" };
  if (brand === "Marine Air") return { board: "passportio", keypad: "passportio" };
  if (kind === "chiller") return { board: "unity", keypad: "elite" };
  return { board: "dglc", keypad: "elite" };
}
