"use client";

import type { UnitModel, VisualFlags } from "@/lib/training/types";

interface Callout {
  n: number;
  label: string;
  tip: string;
}

interface Drawing {
  svg: React.ReactElement;
  callouts: Callout[];
}

const INK = "var(--ink)";
const MUTED = "var(--text-muted)";
const LINE = "var(--line-strong)";
const SUNK = "var(--surface-sunk)";
const WATER = "var(--aqua)";
const HOT = "var(--coral)";
const BRASS = "var(--signal)";

function Num({ n, x, y }: { n: number; x: number; y: number }): React.ReactElement {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill={BRASS} />
      <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--onaccent)">{n}</text>
    </g>
  );
}

function Fins({ x, y, w, h, step = 7 }: { x: number; y: number; w: number; h: number; step?: number }): React.ReactElement {
  const lines: React.ReactElement[] = [];
  for (let fx = x + step; fx < x + w; fx += step) lines.push(<line key={fx} x1={fx} y1={y + 2} x2={fx} y2={y + h - 2} stroke={LINE} strokeWidth="1" />);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={SUNK} stroke={INK} strokeWidth="1.5" />
      {lines}
      <path d={`M${x + 4} ${y + h * 0.3} H${x + w - 4} M${x + 4} ${y + h * 0.7} H${x + w - 4}`} stroke={MUTED} strokeWidth="1.5" fill="none" />
    </g>
  );
}

function CoilBox({ x, y, w, h }: { x: number; y: number; w: number; h: number }): React.ReactElement {
  const rows: React.ReactElement[] = [];
  for (let r = y + 10; r < y + h - 4; r += 11) {
    rows.push(<path key={r} d={`M${x + 8} ${r} q8 -8 16 0 t16 0 t16 0 t16 0 t16 0 t16 0`} fill="none" stroke={WATER} strokeWidth="2" />);
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" fill={SUNK} stroke={INK} strokeWidth="1.5" />
      {rows}
    </g>
  );
}

function Compressor({ x, y, w = 56, h = 72, variable = false }: { x: number; y: number; w?: number; h?: number; variable?: boolean }): React.ReactElement {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={w / 2} fill={SUNK} stroke={INK} strokeWidth="2" />
      <ellipse cx={x + w / 2} cy={y + 6} rx={w / 2 - 4} ry={5} fill="none" stroke={MUTED} />
      <path d={`M${x + w * 0.3} ${y + h + 1} v8 M${x + w * 0.7} ${y + h + 1} v8`} stroke={INK} strokeWidth="2" />
      {variable && <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize="9" fontWeight="700" fill={MUTED}>VAR</text>}
    </g>
  );
}

function Blower({ x, y, r = 26, dc = false }: { x: number; y: number; r?: number; dc?: boolean }): React.ReactElement {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={SUNK} stroke={INK} strokeWidth="1.5" />
      <path d={`M${x} ${y} L${x} ${y - r + 6} M${x} ${y} L${x + (r - 6) * 0.87} ${y + (r - 6) * 0.5} M${x} ${y} L${x - (r - 6) * 0.87} ${y + (r - 6) * 0.5}`} stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill={INK} />
      <rect x={x + r - 4} y={y - 12} width={22} height={24} rx="3" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d={`M${x + r + 20} ${y} h14`} stroke="var(--aqua)" strokeWidth="5" strokeLinecap="round" opacity=".6" />
      {dc && <text x={x} y={y + r + 12} textAnchor="middle" fontSize="9" fontWeight="700" fill={MUTED}>BLDC</text>}
    </g>
  );
}

function Ebox({ x, y, w = 34, h = 58, remote = false }: { x: number; y: number; w?: number; h?: number; remote?: boolean }): React.ReactElement {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={SUNK} stroke={INK} strokeWidth="1.5" strokeDasharray={remote ? "4 3" : undefined} />
      <rect x={x + 6} y={y + 8} width={w - 12} height={10} rx="1" fill="oklch(28% 0.04 150)" />
      <circle cx={x + w / 2} cy={y + h - 12} r={3} fill={HOT} />
    </g>
  );
}

function Pan({ x, y, w, h, composite }: { x: number; y: number; w: number; h: number; composite?: boolean }): React.ReactElement {
  return (
    <g>
      <path d={`M${x} ${y} h${w} l-18 ${h} H${x - 18} Z`} fill={SUNK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <circle cx={x - 6} cy={y + h - 6} r={4} fill="none" stroke={WATER} strokeWidth="2" />
      <circle cx={x + w - 24} cy={y + h - 6} r={4} fill="none" stroke={WATER} strokeWidth="2" />
      <text x={x + w / 2 - 9} y={y + h + 16} textAnchor="middle" fontSize="10" fill={MUTED}>{composite ? "composite drain pan · 2 drains" : "stainless drain pan · 2 drains"}</text>
    </g>
  );
}

function Label({ x, y, children, anchor = "start" }: { x: number; y: number; children: React.ReactNode; anchor?: "start" | "middle" | "end" }): React.ReactElement {
  return <text x={x} y={y} textAnchor={anchor} fontSize="11" fontWeight="600" fill={MUTED} letterSpacing=".04em">{children}</text>;
}

function selfContained(v: VisualFlags, unit: UnitModel): Drawing {
  const compact = v.layout === "sc-compact";
  const dc = v.layout === "sc-dc";
  const variable = unit.compressor === "variable";
  const coilX = compact ? 250 : 300;
  return {
    svg: (
      <svg viewBox="0 0 520 290" role="img" aria-label={`${unit.brand} ${unit.model} layout`} className="w-full h-auto">
        <Pan x={60} y={200} w={420} h={40} composite={v.compositePan} />
        {v.soundCover && <rect x={70} y={92} width={110} height={112} rx="8" fill="none" stroke={MUTED} strokeDasharray="5 4" />}
        <Compressor x={96} y={118} w={dc ? 50 : 60} h={dc ? 60 : 84} variable={variable} />
        {v.soundCover && <Label x={72} y={86}>sound cover</Label>}
        <rect x={170} y={150} width={26} height={16} rx="3" fill={SUNK} stroke={INK} strokeWidth="1.5" />
        <Label x={168} y={146}>RV</Label>
        <CoilBox x={compact ? 60 : 196} y={compact ? 40 : 60} w={compact ? 120 : 96} h={compact ? 60 : 76} />
        <Label x={compact ? 62 : 198} y={compact ? 34 : 54}>{v.titanium ? "titanium condenser" : "cupronickel condenser"}</Label>
        <path d={compact ? "M70 100 V200 M100 100 V200" : "M206 136 V200 M232 136 V200"} stroke={WATER} strokeWidth="4" strokeLinecap="round" />
        <Label x={compact ? 104 : 200} y={196} anchor={compact ? "start" : "end"}>seawater in / out</Label>
        <Fins x={coilX} y={compact ? 110 : 96} w={compact ? 150 : 120} h={compact ? 90 : 104} />
        <Label x={coilX} y={compact ? 104 : 90}>evaporator coil</Label>
        <Blower x={coilX + (compact ? 110 : 92)} y={compact ? 76 : 56} r={compact ? 28 : 30} dc={v.dcBlower} />
        <Label x={coilX + (compact ? 80 : 40)} y={compact ? 36 : 18}>{v.dcBlower ? "high-static DC blower" : "rotatable blower"}</Label>
        <Ebox x={compact ? 420 : 436} y={compact ? 130 : 140} remote={v.eboxRemote} />
        <Label x={compact ? 404 : 436} y={compact ? 126 : 134}>{v.eboxRemote ? "e-box (remote)" : "electric box"}</Label>
        <path d={`M${compact ? 436 : 452} 198 V200`} stroke={INK} />
        <path d={`M${compact ? 400 : 396} 104 c0 -14 -10 -14 -10 0 s-10 14 -10 0`} fill="none" stroke={INK} strokeWidth="1.5" />
        <Label x={compact ? 364 : 356} y={120}>{unit.metering === "captube" ? "cap tube" : unit.metering === "txv" ? "TXV" : unit.metering === "eev" ? "EEV" : "CPV"}</Label>
        {dc && <path d="M110 210 h-30 l-8 10" stroke={HOT} strokeWidth="3" fill="none" />}
        {dc && <Label x={40} y={236}>12 V DC lugs</Label>}
        <Num n={1} x={88} y={110} />
        <Num n={2} x={compact ? 186 : 300} y={compact ? 44 : 66} />
        <Num n={3} x={coilX + (compact ? 140 : 110)} y={compact ? 120 : 108} />
        <Num n={4} x={coilX + (compact ? 150 : 128)} y={compact ? 60 : 34} />
        <Num n={5} x={compact ? 466 : 482} y={compact ? 148 : 160} />
        <Num n={6} x={62} y={224} />
        <Num n={7} x={184} y={176} />
      </svg>
    ),
    callouts: [
      { n: 1, label: variable ? "Variable-speed compressor" : dc ? "DC compressor" : "Rotary compressor", tip: variable ? "Inverter driven; no start surge, speed follows load." : dc ? "Runs from the battery bank through its own controller." : "Hermetic rotary on isolation mounts; shell gets hot on a bad cap." },
      { n: 2, label: "Seawater condenser", tip: v.titanium ? "Titanium tube-in-tube; refrigerant outside, seawater inside. Overboard stream = flow check." : "Cupronickel tube-in-tube; scale builds inside the water tube. Acid-flush when head runs high with good flow." },
      { n: 3, label: "Evaporator coil", tip: "Return air pulls through the fins. Dirty filter here = frozen coil in cool, HPF in heat." },
      { n: 4, label: v.dcBlower ? "BLDC high-static blower" : "Rotatable blower", tip: v.dcBlower ? "Speed controlled by the board; quiet at part load." : "Rotate so the discharge points straight into the duct. Blower cap lives in the e-box." },
      { n: 5, label: v.eboxRemote ? "Electric box (remote-mountable)" : "Electric box", tip: "Board, relays, run cap, terminal block. Low-voltage display cable plugs in here." },
      { n: 6, label: "Drain pan", tip: v.compositePan ? "Composite pan won't rust; two drains, both must run downhill." : "Stainless pan with two drains; trap the drain line so it can't siphon." },
      { n: 7, label: "Reversing valve", tip: "Shifts the cycle for heat. Stuck valve = heat blows cold." },
    ],
  };
}

function dxSplit(unit: UnitModel): Drawing {
  return {
    svg: (
      <svg viewBox="0 0 520 290" role="img" aria-label={`${unit.brand} ${unit.model} split system`} className="w-full h-auto">
        <rect x={20} y={40} width={210} height={210} rx="8" fill="none" stroke={LINE} strokeDasharray="6 5" />
        <Label x={24} y={32}>CONDENSING UNIT · engine room</Label>
        <Compressor x={44} y={120} w={56} h={84} variable={unit.compressor === "variable"} />
        <CoilBox x={116} y={60} w={100} h={80} />
        <Label x={118} y={54}>seawater condenser</Label>
        <path d="M130 140 V236 M160 140 V236" stroke={WATER} strokeWidth="4" strokeLinecap="round" />
        <Label x={134} y={250}>seawater</Label>
        <Ebox x={176} y={160} w={36} h={60} />
        <Label x={180} y={236}>e-box</Label>
        <rect x={214} y={118} width={16} height={12} rx="2" fill={BRASS} />
        <rect x={214} y={150} width={16} height={12} rx="2" fill={BRASS} />
        <Label x={196} y={106}>base valves</Label>
        <path d="M230 124 H300" stroke={HOT} strokeWidth="3" />
        <path d="M230 156 H300" stroke="var(--ocean-bright)" strokeWidth="8" strokeLinecap="round" />
        <Label x={262} y={112}>liquid line</Label>
        <Label x={236} y={178}>suction line (insulated)</Label>
        <rect x={300} y={40} width={200} height={210} rx="8" fill="none" stroke={LINE} strokeDasharray="6 5" />
        <Label x={304} y={32}>AIR HANDLER · in the cabin</Label>
        <path d="M300 124 H330 V140 M300 156 H330 V140" stroke={MUTED} strokeWidth="2" fill="none" />
        <path d="M330 140 c0 -14 10 -14 10 0" fill="none" stroke={INK} strokeWidth="1.5" />
        <Label x={318} y={96}>TXV</Label>
        <Fins x={350} y={100} w={130} h={110} />
        <Label x={352} y={94}>evaporator coil</Label>
        <Blower x={420} y={64} r={26} />
        <rect x={354} y={214} width={122} height={8} rx="2" fill={SUNK} stroke={MUTED} />
        <Label x={356} y={238}>drain pan</Label>
        <Num n={1} x={70} y={112} />
        <Num n={2} x={116} y={66} />
        <Num n={3} x={222} y={102} />
        <Num n={4} x={264} y={140} />
        <Num n={5} x={318} y={160} />
        <Num n={6} x={470} y={110} />
        <Num n={7} x={452} y={44} />
      </svg>
    ),
    callouts: [
      { n: 1, label: unit.compressor === "scroll" ? "Scroll compressor" : "Compressor", tip: unit.compressor === "scroll" ? "Three-phase scrolls must spin the right way; reversed phase is loud and pumps nothing." : "Same rotary family as the self-contained units, in its own box." },
      { n: 2, label: "Seawater condenser", tip: "Cupronickel coil with the pump plumbed uphill into it. Overboard stream is still your first check." },
      { n: 3, label: "Base valves", tip: "Front-seated from the factory to hold the charge. Service ports live here; subcooling is measured at the liquid base valve." },
      { n: 4, label: "Lineset", tip: "Factory charge covers 15 ft. Add per-foot charge for longer runs; insulate the suction line fully or it sweats and loses capacity." },
      { n: 5, label: "TXV at the coil", tip: "Holds 10–25 °F superheat. You cannot charge this system by superheat; use subcooling or weigh it in." },
      { n: 6, label: "Evaporator coil", tip: "Remote from the compressor, so a frozen coil here shows up as low suction back at the condenser." },
      { n: 7, label: "Blower", tip: "Its own power at the air handler; the condensing unit only sees the thermostat signal." },
    ],
  };
}

function chiller(v: VisualFlags, unit: UnitModel): Drawing {
  const stages = Math.max(1, Math.min(2, v.stages ?? 1));
  const mod = (x: number, i: number): React.ReactElement => (
    <g key={i}>
      <rect x={x} y={46} width={170} height={176} rx="8" fill="none" stroke={LINE} strokeDasharray="6 5" />
      <Label x={x + 4} y={40}>{`CHILLER MODULE ${stages > 1 ? i + 1 : ""}`}</Label>
      <Compressor x={x + 14} y={96} w={48} h={76} variable={unit.compressor === "variable"} />
      <CoilBox x={x + 72} y={60} w={90} h={60} />
      <Label x={x + 74} y={56}>seawater condenser</Label>
      <g>
        <rect x={x + 76} y={136} width={84} height={70} rx="3" fill={SUNK} stroke={INK} strokeWidth="1.5" />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => <line key={k} x1={x + 84 + k * 11} y1={140} x2={x + 84 + k * 11} y2={202} stroke={WATER} strokeWidth="2" />)}
      </g>
      <Label x={x + 78} y={220}>brazed-plate evaporator</Label>
      <rect x={x + 16} y={180} width={46} height={28} rx="3" fill={SUNK} stroke={INK} strokeWidth="1.5" />
      <rect x={x + 22} y={186} width={34} height={9} rx="1" fill="oklch(28% 0.04 150)" />
      <Label x={x + 14} y={220}>control</Label>
    </g>
  );
  return {
    svg: (
      <svg viewBox="0 0 520 290" role="img" aria-label={`${unit.brand} ${unit.model} chiller`} className="w-full h-auto">
        {Array.from({ length: stages }, (_, i) => mod(20 + i * 180, i))}
        <path d="M30 262 H200" stroke={WATER} strokeWidth="5" strokeLinecap="round" />
        <circle cx={120} cy={262} r={12} fill={SUNK} stroke={INK} strokeWidth="1.5" />
        <Label x={136} y={282}>seawater pump</Label>
        <path d="M30 262 V276" stroke={INK} strokeWidth="2" />
        <Label x={12} y={288}>thru-hull</Label>
        <path d={`M${20 + stages * 180 - 10} 170 H${430} M${430} 170 V110 H${500}`} stroke="var(--ocean-bright)" strokeWidth="6" strokeLinecap="round" />
        <path d={`M${20 + stages * 180 - 10} 196 H${456} V60 H500`} stroke={WATER} strokeWidth="6" strokeLinecap="round" opacity=".7" />
        <circle cx={430} cy={200} r={14} fill={SUNK} stroke={INK} strokeWidth="1.5" />
        <Label x={408} y={236}>loop circ pump</Label>
        <rect x={468} y={140} width={30} height={44} rx="6" fill={SUNK} stroke={INK} strokeWidth="1.5" />
        <Label x={466} y={198}>exp. tank</Label>
        <rect x={400} y={160} width={22} height={20} rx="3" fill={BRASS} />
        <Label x={352} y={152}>flow switch</Label>
        <rect x={474} y={40} width={40} height={34} rx="4" fill="none" stroke={MUTED} />
        <rect x={474} y={90} width={40} height={34} rx="4" fill="none" stroke={MUTED} />
        <Label x={452} y={34}>air handlers →</Label>
        <Num n={1} x={38} y={90} />
        <Num n={2} x={120} y={66} />
        <Num n={3} x={168} y={140} />
        <Num n={4} x={40} y={174} />
        <Num n={5} x={426} y={150} />
        <Num n={6} x={430} y={224} />
        <Num n={7} x={120} y={246} />
      </svg>
    ),
    callouts: [
      { n: 1, label: unit.compressor === "variable" ? "Inverter compressor" : unit.compressor === "scroll" ? "Scroll compressor" : "Compressor", tip: unit.compressor === "variable" ? "Speed follows loop load; drive faults show on the controller, not as a tripped breaker." : "Each module is its own sealed refrigerant circuit; stages share only water." },
      { n: 2, label: "Seawater condenser", tip: "Same job as on a self-contained unit, bigger pump. Iron anodes on some chiller condensers (FN 325-F14)." },
      { n: 3, label: "Brazed-plate evaporator", tip: "Chills the loop. Freezes and splits if flow drops; freeze stat and flow switch exist to protect it." },
      { n: 4, label: "Module controller", tip: unit.controls.join(", ") + ". Reads loop in/out temps, flow switch, HP/LP and runs the stages." },
      { n: 5, label: "Flow switch", tip: "Must be closed before the compressor may start. Loss of flow for ~10 s on a VARC drops the stage." },
      { n: 6, label: "Loop circ pump", tip: "Fresh water with antifreeze (mandatory). No circ pump = FLOW fault with a perfect overboard stream." },
      { n: 7, label: "Seawater pump", tip: "Often one large pump for all modules, run by the master control." },
    ],
  };
}

function cwAirHandler(v: VisualFlags, unit: UnitModel): Drawing {
  return {
    svg: (
      <svg viewBox="0 0 520 290" role="img" aria-label={`${unit.brand} ${unit.model} air handler`} className="w-full h-auto">
        <rect x={20} y={40} width={480} height={220} rx="8" fill="none" stroke={LINE} strokeDasharray="6 5" />
        <Label x={24} y={32}>CHILLED-WATER AIR HANDLER · in the cabin</Label>
        <rect x={60} y={96} width={14} height={120} rx="3" fill={SUNK} stroke={MUTED} />
        <Label x={48} y={234}>filter</Label>
        <Fins x={86} y={90} w={170} h={130} />
        <Label x={88} y={84}>chilled-water coil</Label>
        <circle cx={256} cy={100} r={5} fill={SUNK} stroke={INK} />
        <Label x={240} y={78}>bleeder</Label>
        {v.electricHeat && <path d="M100 150 h140" stroke={HOT} strokeWidth="3" strokeDasharray="8 4" />}
        {v.electricHeat && <Label x={102} y={168}>electric heat (opt.)</Label>}
        <rect x={100} y={224} width={142} height={8} rx="2" fill={SUNK} stroke={MUTED} />
        <Label x={102} y={248}>drain pan</Label>
        <Blower x={v.dualBlower ? 300 : 320} y={66} r={24} />
        {v.dualBlower && <Blower x={380} y={66} r={24} />}
        <Label x={v.dualBlower ? 282 : 302} y={30}>{v.dualBlower ? "twin blowers" : "rotatable blower"}</Label>
        <path d="M480 130 H330 V150 H256" stroke={WATER} strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M256 190 H480" stroke="var(--ocean-bright)" strokeWidth="5" strokeLinecap="round" />
        <path d="M330 130 V190" stroke={WATER} strokeWidth="4" opacity=".4" />
        <rect x={316} y={116} width={28} height={28} rx="5" fill={SUNK} stroke={INK} strokeWidth="1.5" />
        <path d="M330 130 V118" stroke={BRASS} strokeWidth="3" strokeLinecap="round" />
        <Label x={352} y={162}>3-way motorized valve</Label>
        <Label x={420} y={104}>loop supply</Label>
        <Label x={420} y={208}>loop return</Label>
        <Ebox x={420} y={212} w={30} h={40} />
        <Label x={454} y={246}>e-box</Label>
        <Num n={1} x={170} y={96} />
        <Num n={2} x={330} y={160} />
        <Num n={3} x={v.dualBlower ? 300 : 320} y={104} />
        <Num n={4} x={256} y={118} />
        <Num n={5} x={62} y={90} />
        <Num n={6} x={244} y={232} />
      </svg>
    ),
    callouts: [
      { n: 1, label: "Chilled-water coil", tip: `Design about ${unit.loopGpm ?? 3} GPM. Water in 45 °F, out about 10 °F warmer, air drops 15–20 °F. No refrigerant on board.` },
      { n: 2, label: "3-way motorized valve", tip: "Open on a call, bypass when satisfied so the loop keeps flowing to the other cabins. Stuck closed = warm air with a running blower." },
      { n: 3, label: v.dualBlower ? "Twin blowers" : "Blower", tip: "The only thing on this unit that draws real amps. Weak blower cap = slow fan = sweating coil." },
      { n: 4, label: "Bleeder", tip: "Air collects at the top of the coil after any loop work. Bleed until solid water or the coil only half works." },
      { n: 5, label: "Filter", tip: "Cold wet coil plus blocked return = condensate everywhere. Clean it first." },
      { n: 6, label: "Drain pan", tip: "Trap the drain and keep it downhill. Water in the bilge under a handler is almost always this." },
    ],
  };
}

export function drawingFor(unit: UnitModel): Drawing {
  switch (unit.visual.layout) {
    case "dx-split": return dxSplit(unit);
    case "chiller": return chiller(unit.visual, unit);
    case "cwah": return cwAirHandler(unit.visual, unit);
    default: return selfContained(unit.visual, unit);
  }
}

interface UnitVisualProps {
  unit: UnitModel;
}

export function UnitVisual({ unit }: UnitVisualProps): React.ReactElement {
  const d = drawingFor(unit);
  const photo = unit.photo;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        {photo && (
          <figure className="overflow-hidden rounded-xl border border-line-strong bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element -- factory photo, fixed asset */}
            <img src={photo.src} alt={`${unit.brand} ${unit.model}`} className={`mx-auto block object-contain ${photo.small ? "h-56" : "max-h-[420px] w-full"}`} />
            <figcaption className="flex items-center justify-between gap-3 bg-surface-sunk px-3 py-1.5 text-[11px] text-muted">
              <span>{unit.brand} {unit.model} — factory photo</span>
              <span>{photo.credit}</span>
            </figcaption>
          </figure>
        )}
        <div className="rounded-xl border border-line-strong bg-surface p-3">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted">How it&apos;s laid out</p>
          {d.svg}
        </div>
      </div>
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        {d.callouts.map((c) => (
          <li key={c.n} className="flex gap-3 rounded-lg border border-line bg-surface-sunk px-3 py-2">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-signal text-[11px] font-bold text-onaccent">{c.n}</span>
            <div>
              <p className="text-sm font-semibold text-ink">{c.label}</p>
              <p className="text-xs leading-relaxed text-muted">{c.tip}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
