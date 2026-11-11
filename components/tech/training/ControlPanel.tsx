"use client";

import { useEffect, useMemo, useState } from "react";
import { ADAPTERS, BOARDS, KEYPADS, PUMP_RELAYS, boardsFor, checkConnection, findBoard, findKeypad, findPumpRelay, keypadsFor, type Diagram, type UnitKind, type Vintage } from "@/lib/training/controls";
import { bus, type PumpRelayFault } from "@/lib/training/control-bus";
import { Keypad } from "./Keypad";

interface ControlPanelProps {
  /** Kind of unit on the bench: decides which boards and keypads are offered */
  kind: UnitKind;
  boardId: string;
  keypadId: string;
  adapterId: string | null;
  pumpRelayId: string | null;
  onBoard: (id: string) => void;
  onKeypad: (id: string) => void;
  onAdapter: (id: string | null) => void;
  onPumpRelay: (id: string | null) => void;
}

const chip = (on: boolean, tone: "aqua" | "coral" = "aqua"): string =>
  `rounded-full border px-3 py-1 text-xs font-semibold transition ${on ? (tone === "aqua" ? "border-signal bg-signal text-onaccent" : "border-coral bg-coral text-onaccent") : "border-line bg-paper text-ink-soft hover:text-ink"}`;

const PR_FAULTS: { id: PumpRelayFault; label: string; tip: string }[] = [
  { id: "ok", label: "Healthy", tip: "POWER and PUMP LEDs behave; pump follows any trigger." },
  { id: "noPower", label: "No power to relay", tip: "POWER LED dark. Check the relay's own breaker and AC L1/L2 at the board." },
  { id: "trigger", label: "Trigger input dead", tip: "Unit calls, but its A-B pair never sees voltage: pump output on the unit board, the wire, or the opto input." },
  { id: "open", label: "Relay / triac open", tip: "PUMP LED lights, no voltage at PMP L1-L2. Hardware failure, replace the board." },
  { id: "stuckOn", label: "Triac / relay shorted", tip: "Pump runs with no call. Power off: AC L1 to PMP L1 reads zero ohms." },
  { id: "fuse", label: "Pump fuse blown", tip: "PR8X 15 A pump fuse open; everything lights, nothing pumps." },
];

function PlugJack({ fits, keypadPins, jackPins }: { fits: boolean; keypadPins: number; jackPins: number }): React.ReactElement {
  const pins = (n: number, x: number, y: number, color: string): React.ReactElement[] => Array.from({ length: n }, (_, i) => <rect key={i} x={x + i * 5} y={y} width={3} height={10} fill={color} />);
  return (
    <svg viewBox="0 0 220 60" className="h-14 w-56" aria-hidden>
      <rect x={6} y={14} width={64} height={32} rx={4} fill="var(--surface-sunk)" stroke="var(--ink)" strokeWidth={1.5} />
      {pins(keypadPins, 14 + (8 - keypadPins) * 2.5, 20, "var(--signal)")}
      <text x={38} y={56} textAnchor="middle" fontSize={9} fill="var(--text-muted)">{keypadPins}-pin plug</text>
      <path d={`M72 30 H${fits ? 118 : 100}`} stroke={fits ? "var(--aqua)" : "var(--coral)"} strokeWidth={4} strokeLinecap="round" strokeDasharray={fits ? undefined : "6 5"} />
      {!fits && <text x={109} y={22} textAnchor="middle" fontSize={16} fill="var(--coral)">✕</text>}
      <rect x={120} y={8} width={92} height={44} rx={5} fill="var(--surface-sunk)" stroke="var(--ink)" strokeWidth={1.5} />
      <rect x={140} y={16} width={54} height={28} rx={3} fill="var(--paper)" stroke="var(--line-strong)" />
      {pins(jackPins, 148 + (8 - jackPins) * 2.5, 20, "var(--text-muted)")}
      <text x={166} y={58} textAnchor="middle" fontSize={9} fill="var(--text-muted)">{jackPins}-pin jack on board</text>
    </svg>
  );
}

function Gallery({ diagrams, title }: { diagrams: Diagram[]; title: string }): React.ReactElement | null {
  const [open, setOpen] = useState<Diagram | null>(null);
  if (!diagrams.length) return null;
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted">{title}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {diagrams.map((d) => (
          <button key={d.src} type="button" onClick={() => setOpen(d)} className="shrink-0 overflow-hidden rounded-md border border-line bg-white" title={d.caption}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered manual page */}
            <img src={d.src} alt={d.caption} className="h-24 w-32 object-cover object-top" loading="lazy" />
          </button>
        ))}
      </div>
      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3" onClick={() => setOpen(null)}>
          <div className="max-h-full max-w-5xl overflow-auto rounded-lg bg-white" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered manual page */}
            <img src={open.src} alt={open.caption} className="block max-w-full" />
            <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2 text-xs text-[#222]">
              <span>{open.caption}</span>
              <button type="button" className="rounded border border-[#999] px-2 py-0.5 font-semibold" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const switchLabelFor = (b: { switchLabel?: string; compressorSwitch: "triac" | "relay-board" | "onboard-relay" }): string =>
  b.switchLabel ?? (b.compressorSwitch === "triac" ? "Compressor triac (A-548)" : b.compressorSwitch === "relay-board" ? "Compressor relay board (4120050)" : "Compressor relay K1");

export function ControlPanel({ kind, boardId, keypadId, adapterId, pumpRelayId, onBoard, onKeypad, onAdapter, onPumpRelay }: ControlPanelProps): React.ReactElement {
  const board = findBoard(boardId) ?? BOARDS[0];
  const keypad = findKeypad(keypadId) ?? KEYPADS[0];
  const boards = boardsFor(kind);
  const keypads = keypadsFor(kind);
  const relay = findPumpRelay(pumpRelayId);
  const [prFault, setPrFault] = useState<PumpRelayFault>("ok");
  const [showFacts, setShowFacts] = useState(false);
  const [vintage, setVintage] = useState<Vintage>("current");
  const [source, setSource] = useState<"keypad" | "bench">("keypad");
  const conn = useMemo(() => checkConnection(board, keypad, adapterId, vintage), [board, keypad, adapterId, vintage]);
  const live = conn.status === "ok" || conn.status === "adapter" || conn.status === "cycling";

  useEffect(() => {
    bus.source = source;
    bus.setLink({ boardId: board.id, keypadId: keypad.id, adapterId, status: conn.status, live, phantomVolts: board.phantomVolts, compressorSwitch: board.compressorSwitch, switchLabel: switchLabelFor(board), pumpRelayId: relay?.id ?? null, pumpRelayFault: relay ? prFault : "ok" });
  }, [board, keypad, adapterId, conn.status, live, relay, prFault, source]);

  const adapterOptions = ADAPTERS.filter((a) => a.from === keypad.connector && board.ports.some((p) => p.type === a.to) && (a.boards.length === 0 || a.boards.includes(board.id)));
  const keypadPins = keypad.connector === "rj11-6" ? 6 : keypad.connector === "rj45-8" ? 8 : 4;
  const jackPins = board.ports.some((p) => p.type === keypad.connector) ? keypadPins : board.ports[0].type === "rj45-8" ? 8 : board.ports[0].type === "rj11-6" ? 6 : 4;
  const tone = conn.status === "ok" || conn.status === "adapter" ? "text-aqua" : conn.status === "cycling" ? "text-signal-deep" : "text-coral";

  return (
    <section aria-label="Control box and keypad" className="rounded-xl border border-line-strong bg-surface p-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Control box · board</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {boards.map((b) => <button key={b.id} type="button" onClick={() => onBoard(b.id)} aria-pressed={b.id === board.id} className={chip(b.id === board.id)} title={b.name}>{b.short}<span className="ml-1 font-normal opacity-70">{b.maker}</span></button>)}
          </div>
          <p className="mt-1.5 text-xs text-muted">{board.name} · {board.years}</p>
          <p className="mt-1 text-sm text-ink-soft"><b className="text-ink">Compressor switching:</b> {board.switchNote}</p>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-widest text-aqua">Keypad on the bulkhead</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">This keypad is:</span>
            <button type="button" onClick={() => setVintage("current")} className={chip(vintage === "current")}>current firmware / vendor</button>
            <button type="button" onClick={() => setVintage("old")} className={chip(vintage === "old", "coral")} title="Elite A14/A15, early Passport I/O, Carduff SMXir 2002–2005, Elite sw ≤29 on a U-board">an older one off the boat</button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {keypads.map((k) => <button key={k.id} type="button" onClick={() => onKeypad(k.id)} aria-pressed={k.id === keypad.id} className={chip(k.id === keypad.id)} title={k.name}>{k.name.replace(/ (keypad\/display|display|cabin control|electronic control|touchscreen.*)$/i, "")}<span className="ml-1 font-normal opacity-70">{k.connector === "rj11-6" ? "6p" : k.connector === "rj45-8" ? "8p" : "bus"}</span></button>)}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-sunk p-3">
            <PlugJack fits={conn.status !== "nofit"} keypadPins={keypadPins} jackPins={jackPins} />
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-bold ${tone}`}>{conn.headline}</p>
              <p className="text-xs leading-relaxed text-ink-soft">{conn.detail}</p>
              {(adapterOptions.length > 0 || adapterId) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-muted">Adapter:</span>
                  <button type="button" onClick={() => onAdapter(null)} className={chip(!adapterId)}>none</button>
                  {adapterOptions.map((a) => <button key={a.id} type="button" onClick={() => onAdapter(a.id)} className={chip(adapterId === a.id)} title={a.note}>{a.name}</button>)}
                </div>
              )}
            </div>
          </div>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-widest text-aqua">Pump relay (shared seawater pump)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => onPumpRelay(null)} className={chip(!relay)}>none (pump on this unit)</button>
            {PUMP_RELAYS.map((p) => <button key={p.id} type="button" onClick={() => onPumpRelay(p.id)} aria-pressed={relay?.id === p.id} className={chip(relay?.id === p.id)} title={p.name}>{p.name.replace(/ pump relay.*$/i, "")}<span className="ml-1 font-normal opacity-70">{p.switching}</span></button>)}
          </div>
          {relay && (
            <div className="mt-2 rounded-lg border border-line bg-surface-sunk p-3">
              <p className="text-xs text-muted">{relay.stations} · {relay.maxAmps}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PR_FAULTS.map((f) => <button key={f.id} type="button" onClick={() => setPrFault(f.id)} className={chip(prFault === f.id, f.id === "ok" ? "aqua" : "coral")} title={f.tip}>{f.label}</button>)}
              </div>
              <p className="mt-1.5 text-xs text-ink-soft">{PR_FAULTS.find((f) => f.id === prFault)?.tip}</p>
              <ul className="mt-2 grid gap-1 text-xs text-ink-soft sm:grid-cols-2">{relay.notes.map((n) => <li key={n} className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-aqua" />{n}</li>)}</ul>
              <div className="mt-2"><Gallery diagrams={relay.diagrams} title={`${relay.name} — diagrams`} /></div>
            </div>
          )}

          <button type="button" onClick={() => setShowFacts((v) => !v)} className="mt-4 text-xs font-semibold text-aqua">{showFacts ? "Hide" : "Show"} board and keypad facts</button>
          {showFacts && (
            <div className="mt-2 grid gap-3 text-xs text-ink-soft sm:grid-cols-2">
              <div>
                <p className="font-bold text-ink">{board.name}</p>
                <p className="text-muted">{board.parts.join(" · ")}</p>
                <p className="mt-1"><b>Ports:</b> {board.ports.map((p) => p.label).join(" · ")}</p>
                <p><b>Sensor:</b> {board.sensor}</p>
                <p><b>Pump:</b> {board.pumpOutput}</p>
                <ul className="mt-1 grid gap-1">{board.notes.map((n) => <li key={n} className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-aqua" />{n}</li>)}</ul>
                <p className="mt-1 text-[10px] text-muted">Source: {board.source}</p>
              </div>
              <div>
                <p className="font-bold text-ink">{keypad.name}</p>
                <p className="text-muted">{keypad.years} · {keypad.connector}</p>
                <ul className="mt-1 grid gap-1">{keypad.notes.map((n) => <li key={n} className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-aqua" />{n}</li>)}</ul>
                {keypad.quirks.map((q) => <p key={q.text} className="mt-1 text-signal-deep">{q.text}</p>)}
                <p className="mt-1 text-[10px] text-muted">Source: {keypad.source}</p>
              </div>
            </div>
          )}
          <div className="mt-3 grid gap-3">
            <Gallery diagrams={board.diagrams} title={`${board.short} — board layout and wiring`} />
            <Gallery diagrams={keypad.diagrams} title={`${keypad.name} — pages`} />
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Cabin keypad · live</p>
          {(keypad.photo || keypad.photoOld) && (
            <figure className="mb-3 overflow-hidden rounded-xl border border-line-strong bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- factory photo */}
              <img src={vintage === "old" && keypad.photoOld ? keypad.photoOld : keypad.photo ?? keypad.photoOld} alt={keypad.name} className="mx-auto block max-h-56 object-contain" />
              <figcaption className="bg-surface-sunk px-3 py-1 text-[11px] text-muted">{keypad.name}{vintage === "old" && keypad.photoOld ? " — older revision" : ""} · factory photo</figcaption>
            </figure>
          )}
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted">Unit is run by:</span>
            <button type="button" onClick={() => setSource("keypad")} className={chip(source === "keypad")}>this keypad</button>
            <button type="button" onClick={() => setSource("bench")} className={chip(source === "bench")} title="Jumpered board: the Set-up switches in the simulator run power, mode and the call">bench switches</button>
          </div>
          {source === "keypad" && !live && <p className="mb-2 rounded-md border border-coral/50 bg-coral/10 px-2 py-1 text-xs text-coral">This keypad can&apos;t run the unit as wired, so the unit stays dead. Fix the cable / adapter, or switch to bench switches.</p>}
          <p className="mb-2 text-xs text-muted">{source === "keypad" ? (keypad.style === "twlc" ? "Press it like you would at the panel: any key → Main Menu, UP/DOWN scroll, ENTER selects, BACK backs out. Cool / Heat run the stage; Stage 1 Cool vs Loop Return decides the call. Faults show here; repeated faults shut the stage down (F1) and three shutdowns lock it out." : "Press it like you would on the boat. Set point vs cabin temperature decides the call; the fan buttons set the blower.") : "Bench mode: the Set-up card's Unit power, Mode, Blower and Thermostat switches run the unit. The keypad only displays."}</p>
          <Keypad keypad={keypad} />
        </div>
      </div>
    </section>
  );
}
