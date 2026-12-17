/**
 * Board-centric electrical schematic: the way the box actually looks, with the
 * terminal strip labels off the DGLC / U-board quick-reference cards. Every
 * probe point is a .net element carrying data-net.
 */
import type { Hardware } from "./elec-model";

export interface BoardFace {
  strip: string[];
  jumpers: string;
  dc: [string, string, string];
  name: string;
}

export function boardFace(boardId: string): BoardFace {
  if (boardId === "dglc") return { name: "DGLC", strip: ["L2/N", "L2 COMP", "L2 FAN", "L2 PUMP", "L1 PUMP", "L1", "L1 COMP", "L1 VAL", "L1 FAN"], jumpers: "JP1 CW · JP2 LP · JP3 RESET · JP5 RES", dc: ["GND", "CTRL", "NC 10V"] };
  if (boardId === "a288") return { name: "A-288 (SMXII)", strip: ["L2", "COMP L2", "FAN L2", "PUMP L2", "PUMP L1", "L1", "COMP L1 (A-548)", "REV L1", "FAN L1"], jumpers: "CXP keypad · A-548 triac off-board", dc: ["—", "—", "—"] };
  if (boardId === "passportio") return { name: "Passport I/O", strip: ["L2", "COMP L2", "FAN L2", "PUMP L2", "PUMP L1", "L1", "COMP L1", "VALVE L1", "FAN L1"], jumpers: "JP1 CW · JP2 LP · P1 heat-only in program", dc: ["GND", "SIG", "10V"] };
  return { name: "U-board (Unity / ICM)", strip: ["L2", "COMP L2", "FAN L2", "PUMP L2", "PUMP L1", "L1", "COMP L1", "VALVE L1", "FAN L1"], jumpers: "JP1 CW · JP2 LP · JP5 RES SEL", dc: ["DC−", "FAN", "DC+ 10V"] };
}

const net = (id: string, x: number, y: number, r = 7): string => `<g class="net" data-net="${id}" tabindex="0" role="button"><circle cx="${x}" cy="${y}" r="${r + 5}" fill="transparent"/><circle class="netdot" cx="${x}" cy="${y}" r="${r}"/></g>`;
const t = (x: number, y: number, s: string, cls = "lbl", anchor = "middle"): string => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;

export function elecBoardSvg(H: Hardware, face: BoardFace): string {
  const STRIP_X = 334, STRIP_Y = 300, PITCH = 49;
  const stripNets = ["B_L2", "", "", "", "B_PUMP", "B_L1", "B_COMP", "B_VAL", "B_FAN"];
  let strip = "";
  face.strip.forEach((lab, i) => {
    const x = STRIP_X + i * PITCH;
    strip += `<rect x="${x - 17}" y="${STRIP_Y - 16}" width="34" height="32" rx="3" class="screw"/><circle cx="${x}" cy="${STRIP_Y}" r="8" class="screwhead"/>`;
    const words = lab.replace(" (A-548)", "").split(" ");
    strip += t(x, STRIP_Y + 30, words[0], "lbl small") + (words[1] ? t(x, STRIP_Y + 42, words.slice(1).join(" "), "lbl tiny") : "");
    if (stripNets[i]) strip += net(stripNets[i], x, STRIP_Y, 6);
  });
  const dcHeader = `<rect x="340" y="118" width="96" height="22" rx="3" class="hdr"/>${t(388, 108, "DC FAN", "lbl small")}${face.dc.map((d, i) => t(356 + i * 32, 155, d, "lbl tiny")).join("")}${net("DC_GND", 356, 129, 5)}${net("DC_CTRL", 388, 129, 5)}${net("DC_NC", 420, 129, 5)}`;
  const jacks = `<rect x="460" y="112" width="40" height="30" rx="3" class="jack"/>${t(480, 108, "MA DISP", "lbl tiny")}<rect x="510" y="112" width="40" height="30" rx="3" class="jack"/>${t(530, 108, "AIR", "lbl tiny")}<rect x="560" y="112" width="40" height="30" rx="3" class="jack"/>${t(580, 108, "CAN", "lbl tiny")}`;
  const hpl = `<rect x="618" y="118" width="60" height="22" rx="3" class="hdr"/>${t(648, 108, "HP / LP", "lbl small")}${net("HPS_1", 630, 129, 5)}${net("LPS_1", 666, 129, 5)}`;
  const leds = `<circle id="ledPower" cx="330" cy="200" r="6" class="led"/>${t(330, 220, "POWER", "lbl tiny")}<circle id="ledFault" cx="370" cy="200" r="6" class="led"/>${t(370, 220, "FAULT", "lbl tiny")}<rect id="mov" x="400" y="190" width="22" height="20" rx="10" class="mov"/>${t(411, 225, "MOV", "lbl tiny")}`;
  const relays = ["K COMP", "K FAN", "K PUMP", "K VAL"].map((k, i) => `<rect id="k${i}" x="${455 + i * 58}" y="178" width="48" height="40" rx="4" class="relay"/>${t(479 + i * 58, 202, k, "lbl tiny")}`).join("");
  const jumpers = `<text class="lbl tiny" x="330" y="250" text-anchor="start">${face.jumpers}</text><rect id="jp1" x="700" y="236" width="18" height="10" rx="2" class="jp"/>${t(709, 232, "JP1", "lbl tiny")}<rect id="jp3" x="730" y="236" width="18" height="10" rx="2" class="jp"/>${t(739, 232, "JP3", "lbl tiny")}`;
  const board = `<rect x="310" y="90" width="460" height="260" rx="8" class="board"/>${t(320, 82, `${face.name} control board · electric box`, "lbl", "start")}${dcHeader}${jacks}${hpl}${leds}${relays}${jumpers}${strip}`;

  const display = `<rect x="470" y="14" width="120" height="48" rx="6" class="disp"/><text id="dispTxt" class="disptxt" x="530" y="44" text-anchor="middle"></text>${t(530, 8, "keypad on the bulkhead", "lbl tiny")}<path id="wDisp" class="wire" d="M480 62 V112"/>`;

  const supply = `<rect x="20" y="100" width="110" height="70" rx="6" class="box"/>${t(75, 92, "shore inlet", "lbl small")}${net("SHORE_L1", 45, 125)}${t(45, 150, "L1", "lbl tiny")}${net("SHORE_N", 75, 125)}${t(75, 150, "N / L2", "lbl tiny")}${net("GND", 105, 125)}${t(105, 150, "G", "lbl tiny")}<circle id="polLed" cx="110" cy="112" r="4" class="led"/>
    <rect x="20" y="200" width="110" height="60" rx="6" class="box"/>${t(75, 192, "A/C breaker", "lbl small")}<rect id="brkLever" x="60" y="210" width="30" height="14" rx="3" class="lever"/><text id="brkTxt" class="lbl tiny" x="75" y="250" text-anchor="middle">ON</text>${net("BRK", 115, 230)}
    <rect x="20" y="290" width="110" height="60" rx="6" class="box"/>${t(75, 282, "unit terminal block", "lbl small")}${net("TB_L1", 45, 318)}${t(45, 340, "L1", "lbl tiny")}${net("TB_L2", 75, 318)}${t(75, 340, "L2/N", "lbl tiny")}<circle cx="105" cy="318" r="6" class="screwhead"/>${t(105, 340, "G", "lbl tiny")}
    <path id="w1" class="wire" d="M45 135 V200 H60"/><path id="w2" class="wire" d="M115 230 H140 V318 H130"/><path id="w3" class="wire" d="M130 318 H180 V300 H${STRIP_X + 5 * PITCH - 20}"/><path id="w3b" class="wire" d="M75 135 V290"/><path id="w3c" class="wire" d="M75 350 V372 H${STRIP_X} V${STRIP_Y + 16}"/>`;

  const compX = 880, compY = 150;
  const startAssist = H.startAssist === "ptcr"
    ? `<rect x="940" y="300" width="40" height="22" rx="4" class="part"/>${t(960, 338, "PTCR", "lbl tiny")}${net("PTC_1", 940, 311, 5)}${net("PTC_2", 980, 311, 5)}`
    : H.startAssist === "relay"
      ? `<rect x="930" y="296" width="56" height="30" rx="4" class="part"/>${t(958, 340, "start relay", "lbl tiny")}${net("SR_1", 936, 311, 5)}${net("SR_2", 958, 311, 5)}${net("SR_5", 980, 311, 5)}<rect x="930" y="356" width="26" height="40" rx="4" class="cap"/>${t(943, 410, "start cap", "lbl tiny")}${net("SCAP_1", 943, 360, 4)}${net("SCAP_2", 943, 392, 4)}`
      : "";
  const compressor = `<g id="ecomp"><circle cx="${compX}" cy="${compY}" r="56" class="comp" id="ecompBody"/></g>${t(compX, compY - 66, "compressor", "lbl")}<text id="ecompTxt" class="lbl tiny" x="${compX}" y="${compY - 4}" text-anchor="middle">Off</text>
    ${t(compX - 30, compY + 56, "C", "lbl tiny")}${t(compX, compY + 64, "S", "lbl tiny")}${t(compX + 30, compY + 56, "R", "lbl tiny")}
    <rect x="${compX - 86}" y="${compY + 28}" width="30" height="16" rx="3" class="part"/>${t(compX - 71, compY + 62, "overload", "lbl tiny")}${net("OL_1", compX - 86, compY + 36, 5)}
    <path id="w5" class="wire" d="M${STRIP_X + 6 * PITCH} ${STRIP_Y - 16} V260 H${compX - 110} V${compY + 36} H${compX - 86}"/><path id="w5b" class="wire" d="M${compX - 56} ${compY + 36} H${compX - 30}"/>
    <rect id="capBody" x="${compX + 72}" y="${compY + 36}" width="26" height="46" rx="5" class="cap"/>${t(compX + 85, compY + 98, "run cap", "lbl tiny")}<text id="capTxt" class="lbl tiny" x="${compX + 85}" y="${compY + 110}" text-anchor="middle"></text>${net("CAP_1", compX + 85, compY + 40, 4)}${net("CAP_2", compX + 85, compY + 78, 4)}
    <path id="wCap" class="wire" d="M${compX + 30} ${compY + 36} H${compX + 60} V${compY + 40} H${compX + 72}"/><path class="wire" d="M${compX + 85} ${compY + 82} V${compY + 120} H${compX} V${compY + 44}"/>${startAssist}`;

  const blower = H.dcBlower
    ? `<g id="efan"><circle cx="760" cy="430" r="30" class="fan"/><path d="M760 405 L768 430 L760 455 L752 430 Z" class="fanblade"/></g>${t(760, 475, "DC blower (WhisperCool)", "lbl tiny")}${net("FAN_M", 725, 430)}<path id="w7" class="wire" d="M${STRIP_X + 8 * PITCH} ${STRIP_Y + 16} V430 H725"/><path class="wire dc" d="M388 140 V470 H730"/>`
    : `<g id="efan"><circle cx="760" cy="430" r="30" class="fan"/><path d="M760 405 L768 430 L760 455 L752 430 Z" class="fanblade"/></g>${t(760, 475, "blower", "lbl tiny")}${net("FAN_M", 725, 430)}<path id="w7" class="wire" d="M${STRIP_X + 8 * PITCH} ${STRIP_Y + 16} V430 H725"/><rect x="800" y="408" width="22" height="40" rx="4" class="cap"/>${t(811, 462, "fan cap", "lbl tiny")}${net("FCAP_1", 811, 412, 4)}${net("FCAP_2", 811, 444, 4)}`;

  const pump = H.prp
    ? `<rect x="180" y="400" width="150" height="110" rx="6" class="box"/>${t(255, 392, "pump relay panel", "lbl small")}<circle id="prpPower" cx="200" cy="418" r="5" class="led"/>${t(200, 433, "POWER", "lbl tiny")}<circle id="prpPump" cx="245" cy="418" r="5" class="led"/>${t(245, 433, "PUMP", "lbl tiny")}
      ${net("PRP_AC_L1", 200, 455, 5)}${net("PRP_AC_L2", 222, 455, 5)}${t(211, 472, "AC L1 L2", "lbl tiny")}${net("PRP_A", 262, 455, 5)}${net("PRP_B", 284, 455, 5)}${t(273, 472, "A B (unit)", "lbl tiny")}${net("PRP_PMP_L1", 200, 492, 5)}${net("PRP_PMP_L2", 222, 492, 5)}${t(211, 507, "PMP L1 L2", "lbl tiny")}
      <path id="w6" class="wire" d="M${STRIP_X + 4 * PITCH} ${STRIP_Y + 16} V380 H262 V455"/><g id="epump"><circle cx="110" cy="470" r="22" class="pump"/><path d="M110 455 L118 470 L110 485 L102 470 Z" class="fanblade"/></g>${t(110, 505, "seawater pump", "lbl tiny")}${net("PUMP_M", 140, 470)}<path id="w6b" class="wire" d="M200 492 V520 H140 V470"/>`
    : `<g id="epump"><circle cx="230" cy="460" r="26" class="pump"/><path d="M230 442 L239 460 L230 478 L221 460 Z" class="fanblade"/></g>${t(230, 500, "seawater pump", "lbl tiny")}${net("PUMP_M", 268, 460)}<path id="w6" class="wire" d="M${STRIP_X + 4 * PITCH} ${STRIP_Y + 16} V460 H268"/>`;

  const switches = `<rect x="640" y="20" width="60" height="26" rx="4" class="part"/>${t(670, 16, "HP switch", "lbl tiny")}${net("HPS_2", 700, 33, 5)}<path class="wire" d="M630 118 V60 H640 V33 H640"/><path class="wire" d="M700 33 H720 V118 H666"/>
    <rect x="720" y="60" width="60" height="26" rx="4" class="part"/>${t(750, 56, "LP switch", "lbl tiny")}${net("LPS_2", 780, 73, 5)}`;
  const valve = `<rect x="600" y="372" width="50" height="26" rx="4" class="part"/>${t(625, 412, "rev valve coil", "lbl tiny")}${net("VAL_2", 660, 385, 5)}<path id="w8" class="wire" d="M${STRIP_X + 7 * PITCH} ${STRIP_Y + 16} V385 H600"/>`;

  const compNets = net("C", compX - 30, compY + 36) + net("S", compX, compY + 44) + net("R", compX + 30, compY + 36);
  const probes = `<g id="probeA" class="probe" hidden><circle r="11" class="pa"/><text y="4" text-anchor="middle">A</text></g><g id="probeB" class="probe" hidden><circle r="11" class="pb"/><text y="4" text-anchor="middle">B</text></g>`;
  return `<svg viewBox="0 0 1020 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Electrical box schematic">${supply}${board}${display}${compressor}${blower}${pump}${switches}${valve}<g id="spark" opacity="0"><path d="M${compX - 50} ${compY + 60} l8 -12 l6 10 l9 -14" class="spark"/></g>${compNets}${probes}</svg>`;
}
