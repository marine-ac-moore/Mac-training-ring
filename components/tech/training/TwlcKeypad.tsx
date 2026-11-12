"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Keypad as KeypadDef } from "@/lib/training/controls";
import { bus, type ControlState, type Link, type Telemetry, type TripCode } from "@/lib/training/control-bus";

/**
 * Cruisair TWLC display keypad emulator: 4-line LCD, COOL / HEAT / FAULT lights,
 * UP / DOWN / ENTER / BACK. Menus follow manual L-2199; the sustained-shutdown
 * and 'call for service' lock-out follow FN 288-I09 v35 plus the MarineAC unlock sheet.
 */

interface TwlcKeypadProps {
  keypad: KeypadDef;
}

type Screen = "default" | "menu" | "params" | "edit" | "onoff" | "status" | "staging" | "faultlog" | "history" | "output" | "iolog" | "gas" | "fault";
type TwlcMode = "Off" | "Cool" | "Heat" | "Aux Heat" | "RevCyc/Heaters";

const COLS = 20;
const MENU: readonly string[] = ["Off", "Cool", "Heat", "Aux Heat", "RevCyc/Heaters", "Chiller On/Off", "Chiller Status", "Parameter Setting", "Chiller Staging", "Fault Log", "Fault History", "Output Status", "Input/Output Log", "Refrigerant Gas"];
const MODES: readonly TwlcMode[] = ["Off", "Cool", "Heat", "Aux Heat", "RevCyc/Heaters"];

interface NumParam { id: string; label: string; value: number; step: number; min: number; max: number; dp: number }
interface ChoiceParam { id: string; label: string; value: string; opts: readonly string[] }
interface ActionParam { id: string; label: string }
type Param = NumParam | ChoiceParam | ActionParam;

const num = (id: string, label: string, value: number, min: number, max: number, step = 1, dp = 0): NumParam => ({ id, label, value, step, min, max, dp });
const choice = (id: string, label: string, value: string, opts: readonly string[]): ChoiceParam => ({ id, label, value, opts });

/** Factory defaults from L-2199 p14 */
function factoryParams(): Param[] {
  return [
    num("vac", "VAC Calibrate", 230, 100, 260),
    num("swauto", "SW Auto Change", 38, 30, 50),
    num("coolDiff", "Cool Diff", 2, 1, 10),
    num("heatDiff", "Heat Diff", 2, 1, 10),
    num("s1c", "Stage 1 Cool", 47, 35, 70, 0.1, 1), num("s1h", "Stage 1 Heat", 110, 80, 130, 0.1, 1),
    num("s2c", "Stage 2 Cool", 48, 35, 70, 0.1, 1), num("s2h", "Stage 2 Heat", 109, 80, 130, 0.1, 1),
    num("s3c", "Stage 3 Cool", 49, 35, 70, 0.1, 1), num("s3h", "Stage 3 Heat", 108, 80, 130, 0.1, 1),
    num("s4c", "Stage 4 Cool", 50, 35, 70, 0.1, 1), num("s4h", "Stage 4 Heat", 107, 80, 130, 0.1, 1),
    num("s5c", "Stage 5 Cool", 51, 35, 70, 0.1, 1), num("s5h", "Stage 5 Heat", 106, 80, 130, 0.1, 1),
    num("s6c", "Stage 6 Cool", 52, 35, 70, 0.1, 1), num("s6h", "Stage 6 Heat", 105, 80, 130, 0.1, 1),
    choice("loopPump", "Loop Pump", "Auto", ["Auto", "Cont"]),
    choice("seaPump", "SeaWater Pump", "Auto", ["Auto", "Cont"]),
    choice("buzzer", "Buzzer", "On", ["On", "Off"]),
    num("dly", "Chiller#1 Dly", 15, 0, 120),
    num("acLow", "ACLowLim@230v", 170, 150, 200),
    num("loopTd", "Loop TD max", 15, 5, 25, 0.1, 1),
    choice("deg", "Degrees", "Fahrenheit", ["Fahrenheit", "Celsius"]),
    { id: "factory", label: "Factory Setting" },
    { id: "saveUser", label: "Save User Setting" },
    { id: "restoreUser", label: "RestoreUser Setting" },
    { id: "clearLogs", label: "Clear Logs" },
  ];
}

const isNum = (p: Param): p is NumParam => "step" in p;
const isChoice = (p: Param): p is ChoiceParam => "opts" in p;

/** TWLC fault names for the sim's safety trips (L-2199 p22). OL is the compressor's own overload: the board only sees the amps drop. */
const TRIP_WORD: Record<TripCode, string | null> = { HPF: "High Discharge Pres", LPF: "Low Suction Pres", FLOW: "Flow Switch Open", FRZ: "Loop Low Temp", OL: null };
const SHUTDOWN_AFTER: Record<TripCode, number> = { HPF: 3, LPF: 3, FLOW: 5, FRZ: 3, OL: 99 };
const LOCKOUT_AFTER = 3;

interface FaultRec { word: string; code: TripCode; runHr: number }

interface Protection {
  lastCode: TripCode | null;
  consecutive: number;
  shutdowns: number;
  /** why the stage is off: user disabled (D1) or sustained shutdown (F1) */
  offBy: "user" | "fault" | null;
  history: FaultRec[];
  counts: Partial<Record<TripCode, number>>;
}

const freshProtection = (): Protection => ({ lastCode: null, consecutive: 0, shutdowns: 0, offBy: null, history: [], counts: {} });

const pad = (s: string): string => (s.length >= COLS ? s.slice(0, COLS) : s + " ".repeat(COLS - s.length));
/** A list line: one leading column for the cursor, label left, value right. */
const row = (label: string, value: string): string => {
  const room = COLS - value.length - 2;
  return pad(` ${label.length > room ? label.slice(0, room) : label.padEnd(room)} ${value}`);
};
const item = (s: string): string => pad(` ${s}`);
const fmt = (v: number, dp: number): string => v.toFixed(dp);
const f1 = (v: number): string => `${v.toFixed(1)}F`;

export function TwlcKeypad({ keypad }: TwlcKeypadProps): React.ReactElement {
  const [, tick] = useState(0);
  const state: ControlState = bus.state, telemetry: Telemetry = bus.telemetry, link: Link = bus.link;
  const live = link.status === "ok" || link.status === "adapter" || link.status === "cycling";
  const liveRef = useRef(live);
  useEffect(() => { liveRef.current = live; }, [live]);
  const [screen, setScreen] = useState<Screen>("default");
  const [cursor, setCursor] = useState(0);
  const [mode, setMode] = useState<TwlcMode>("Off");
  const [params, setParams] = useState<Param[]>(factoryParams);
  const [editIdx, setEditIdx] = useState(-1);
  const [editVal, setEditVal] = useState(0);
  const [gas, setGas] = useState<"R22/R417/R407C" | "R410a">("R410a");
  const [net, setNet] = useState<"Net OK" | "Wait" | "">("");
  const [flash, setFlash] = useState("");
  const protRef = useRef<Protection>(freshProtection());
  const [prot, setProt] = useState<Protection>(freshProtection);
  const prevTrip = useRef<TripCode | null>(null);
  /** Publish the protection record for rendering (the ref is the working copy, touched only in handlers). */
  const bump = useCallback((): void => setProt({ ...protRef.current, history: [...protRef.current.history], counts: { ...protRef.current.counts } }), []);

  const param = useCallback((id: string): Param | undefined => params.find((p) => p.id === id), [params]);
  const numVal = useCallback((id: string): number => { const p = param(id); return p && isNum(p) ? p.value : 0; }, [param]);

  /* Keypad → board: mode, enable, set point */
  useEffect(() => {
    const power = mode !== "Off" && mode !== "Aux Heat";
    const heat = mode === "Heat" || mode === "RevCyc/Heaters";
    const setpoint = heat ? numVal("s1h") : numVal("s1c");
    bus.setState({ power, mode: heat ? "heat" : "cool", fanAuto: true, setpoint, enabled: prot.offBy === null });
  }, [mode, numVal, prot.offBy]);

  useEffect(() => () => { bus.setState({ enabled: true, locked: false }); }, []);

  /* Board → keypad: re-render on every bus change; count faults, sustained shutdowns and the lock-out as they arrive */
  useEffect(() => bus.subscribe(() => {
    tick((n) => n + 1);
    // a bench switch (or a new service call) changed power / mode on the bus: follow it on the display
    const st = bus.state;
    setMode((m) => {
      const heat = m === "Heat" || m === "RevCyc/Heaters", on = m !== "Off" && m !== "Aux Heat";
      if (!st.power) return on ? "Off" : m;
      if (!on) return st.mode === "heat" ? "Heat" : "Cool";
      if (st.mode === "heat" && !heat) return "Heat";
      if (st.mode === "cool" && heat) return "Cool";
      return m;
    });
    const t = bus.telemetry, trip = t.trip;
    if (trip === prevTrip.current) return;
    prevTrip.current = trip;
    const word = trip ? TRIP_WORD[trip] : null;
    if (!trip || !word || !liveRef.current) return;
    const P = protRef.current;
    P.history = [{ word, code: trip, runHr: t.runSec / 3600 }, ...P.history].slice(0, 300);
    P.counts[trip] = (P.counts[trip] ?? 0) + 1;
    P.consecutive = P.lastCode === trip ? P.consecutive + 1 : 1;
    P.lastCode = trip;
    if (P.consecutive >= SHUTDOWN_AFTER[trip]) {
      P.consecutive = 0;
      P.shutdowns += 1;
      P.offBy = "fault";
      bus.setState({ enabled: false, locked: P.shutdowns >= LOCKOUT_AFTER });
    }
    setScreen("fault");
    bump();
  }), [bump]);

  const unlockKey = Math.abs(numVal("s6c") - 59.8) < 0.05 && Math.abs(numVal("s6h") - 98.2) < 0.05;

  const flashMsg = useCallback((m: string): void => { setFlash(m); window.setTimeout(() => setFlash(""), 1500); }, []);

  /* ---------- screens ---------- */
  const listFor = useCallback((s: Screen): string[] => {
    const P = prot, t = telemetry;
    switch (s) {
      case "menu": return MENU.map((m) => (MODES.includes(m as TwlcMode) && m === mode ? `*${m}` : ` ${m}`));
      case "params": return params.map((p) => (isNum(p) ? row(p.label, fmt(p.value, p.dp)) : isChoice(p) ? row(p.label, p.value) : item(p.label)));
      case "onoff": {
        const l1 = state.locked ? "call for service" : P.offBy === "fault" ? "ShutDown" : P.offBy === "user" ? "Disable" : "Enable";
        return [row("Chiller 1", l1), row("Chiller 2", "Absent"), row("Chiller 3", "Absent"), row("Chiller 4", "Absent"), row("Chiller 5", "Absent"), row("Chiller 6", "Absent")];
      }
      case "status": return [
        item("Chiller #1"), row("Stage #1", "Rotate"), row("Compressor", t.running ? "On" : "Off"), row("LoopWater Ret", f1(t.cabin)), row("Loop Water Out", f1(t.supply)),
        row("Flow Switch", t.flowOk ? "OK" : "Fault"), row("Suction Pres", t.suctP.toFixed(1)), row("Dischg. Pres", t.headP.toFixed(1)), row("Comp. Amp", t.amps.toFixed(1)),
        row("ComSeawater In", f1(t.sw)), row("Sea Water Out", f1(t.waterOut)), row("Restart Delay", t.calling && !t.running ? String(numVal("dly")) : "0"),
        row("AC Voltage", String(numVal("vac"))), row("Software Ver#", "40"), row("Network", "OK")];
      case "staging": return [row("CS", "1R"), row("Set Chiller #", "1"), row("Set Stage #", "1 Up/Dn"), item("Set Rotate"), item("Initialize"), item(net)];
      case "faultlog": {
        const c = P.counts;
        return [item("Chiller #1 Fault Log"), row("Total Faults", String(P.history.length)), row("Low AC Voltage", "0"), row("Flow Switch", String(c.FLOW ?? 0)), row("Low Suction", String(c.LPF ?? 0)), row("High Discharge", String(c.HPF ?? 0)), row("Loop Low Temp", String(c.FRZ ?? 0)), row("Loop High Temp", "0"), row("SeaWtr Low Temp", "0"), row("Eprom Errors", "0"), row("Loss of Network", "0")];
      }
      case "history": return P.history.length ? P.history.flatMap((f, i) => [row(`Fault# ${i + 1}`, `At ${f.runHr.toFixed(1)} Hr`), item(f.word)]) : [item("Chiller 1 Fault Hist"), item("no faults logged")];
      case "output": return [row("Compressor 1", t.running ? "On" : "Off"), row("Rev. Valve 1", t.running && state.mode === "heat" ? "On" : "Off"), row("Sea Water Pump", t.calling || t.running ? "On" : "Off"), row("Loop Water Pump", state.power ? "On" : "Off"), row("Heater 1", mode === "Aux Heat" ? "On" : "Off")];
      case "iolog": return [item("Chiller#1 In/Out Log"), row("Compressor Hr", String(Math.floor(t.runSec / 3600))), row("Suct Ps Min", t.suctP.toFixed(0)), row("Discg Ps Max", t.headP.toFixed(0)), row("Comp Cur Max", t.amps.toFixed(1)), row("AC Volts Min", String(numVal("vac")))];
      case "gas": return [`${gas === "R22/R417/R407C" ? "*" : " "}R22/R417/R407C`, `${gas === "R410a" ? "*" : " "}R410a`].map(pad);
      default: return [];
    }
  }, [params, mode, state, telemetry, gas, net, numVal, prot]);

  /** A board fault stays on the screen until Enter clears it (L-2199: 'push Enter to clear') */
  const faultPending = live && telemetry.trip !== null && TRIP_WORD[telemetry.trip] !== null;
  const showingFault = screen === "fault" || (screen === "default" && faultPending);

  function lines(): string[] {
    if (!live) return link.status === "nofit" ? [] : [pad(""), pad("   no comm"), pad(""), pad("")];
    if (showingFault) {
      const P = prot, word = P.history[0]?.word ?? "System Fault";
      return [pad("System Fault"), pad(P.offBy === "fault" ? (state.locked ? "F1 call for service" : "F1 sustained shutdn") : "Chiller 1"), pad(word), pad("Push Enter to Clear")];
    }
    if (screen === "edit") {
      const p = params[editIdx];
      if (!p) return [];
      return [pad(p.label), pad(isNum(p) ? `> ${fmt(editVal, p.dp)}` : `> ${(p as ChoiceParam).opts[editVal]}`), pad("Up/Dn change"), pad("Enter save  Back")];
    }
    if (screen === "default") {
      const P = prot;
      const c1 = telemetry.running ? "C1" : P.offBy === "fault" ? "F1" : P.offBy === "user" ? "D1" : mode === "Aux Heat" ? "H1" : "  ";
      return [pad(c1), pad(`${mode === "Off" ? " " : "*"}${mode}`), row(" Loop Supply", f1(telemetry.supply)), row(" Loop Return", f1(telemetry.cabin))];
    }
    const items = listFor(screen);
    if (!items.length) return [pad("")];
    const start = Math.max(0, Math.min(cursor, items.length - 4));
    return items.slice(start, start + 4).map((it, i) => (start + i === cursor && screen !== "status" && screen !== "faultlog" && screen !== "history" && screen !== "iolog" && screen !== "output" ? `>${it.slice(1)}` : it));
  }

  /* ---------- buttons ---------- */
  const go = useCallback((s: Screen): void => { setScreen(s); setCursor(0); }, []);

  const enter = useCallback((): void => {
    const P = protRef.current;
    if (showingFault) { bus.ackFault(); prevTrip.current = null; go("default"); return; }
    if (screen === "default") { go("menu"); return; }
    if (screen === "menu") {
      const item = MENU[cursor];
      if (MODES.includes(item as TwlcMode)) { setMode(item as TwlcMode); go("default"); return; }
      const map: Record<string, Screen> = { "Chiller On/Off": "onoff", "Chiller Status": "status", "Parameter Setting": "params", "Chiller Staging": "staging", "Fault Log": "faultlog", "Fault History": "history", "Output Status": "output", "Input/Output Log": "iolog", "Refrigerant Gas": "gas" };
      go(map[item] ?? "menu"); return;
    }
    if (screen === "params") {
      const p = params[cursor];
      if (!p) return;
      if (p.id === "factory") {
        // Factory Setting commits the dealer unlock when the 59.8 / 98.2 key is in and the chiller was re-enabled.
        if (state.locked && unlockKey && P.offBy === null) { P.shutdowns = 0; P.consecutive = 0; bus.setState({ locked: false, enabled: true }); flashMsg("Unlocked"); } else flashMsg("Factory defaults");
        setParams(factoryParams()); bump(); return;
      }
      if (p.id === "saveUser") { flashMsg("Saved (wait 30 s)"); return; }
      if (p.id === "restoreUser") { flashMsg("User settings"); return; }
      if (p.id === "clearLogs") { P.history = []; P.counts = {}; flashMsg("Logs cleared"); bump(); return; }
      setEditIdx(cursor);
      setEditVal(isNum(p) ? p.value : isChoice(p) ? p.opts.indexOf(p.value) : 0);
      setScreen("edit"); return;
    }
    if (screen === "edit") {
      setParams((ps) => ps.map((p, i) => (i !== editIdx ? p : isNum(p) ? { ...p, value: editVal } : isChoice(p) ? { ...p, value: p.opts[editVal] ?? p.value } : p)));
      setScreen("params"); return;
    }
    if (screen === "onoff") {
      if (cursor !== 0) return;
      if (state.locked) {
        if (!unlockKey) { flashMsg("call for service"); return; }
        P.offBy = null; bus.setState({ enabled: true }); bus.ackFault(); prevTrip.current = null; flashMsg("Enabled: now Factory Setting"); bump(); return;
      }
      if (P.offBy) { P.offBy = null; bus.setState({ enabled: true }); bus.ackFault(); prevTrip.current = null; } else { P.offBy = "user"; bus.setState({ enabled: false }); }
      bump(); return;
    }
    if (screen === "staging") {
      if (cursor === 4) { setNet("Wait"); window.setTimeout(() => setNet("Net OK"), 1200); }
      return;
    }
    if (screen === "gas") { setGas(cursor === 0 ? "R22/R417/R407C" : "R410a"); return; }
    if (screen === "status" || screen === "faultlog" || screen === "history" || screen === "iolog" || screen === "output") return;
  }, [screen, showingFault, cursor, params, editIdx, editVal, state.locked, unlockKey, go, flashMsg, bump]);

  const back = useCallback((): void => {
    if (screen === "edit") { setScreen("params"); return; }
    if (screen === "default" || screen === "menu" || screen === "fault") { go("default"); return; }
    go("menu");
  }, [screen, go]);

  const move = useCallback((dir: 1 | -1, big = false): void => {
    if (screen === "default") { go("menu"); return; }
    if (screen === "fault") return;
    if (screen === "edit") {
      const p = params[editIdx];
      if (!p) return;
      if (isNum(p)) setEditVal((v) => Math.min(p.max, Math.max(p.min, Math.round((v + dir * (big ? 1 : p.step)) * 10) / 10)));
      else if (isChoice(p)) setEditVal((v) => (v + dir + p.opts.length) % p.opts.length);
      return;
    }
    const n = screen === "menu" ? MENU.length : listFor(screen).length;
    setCursor((c) => Math.min(Math.max(0, c - dir), Math.max(0, n - 1)));
  }, [screen, params, editIdx, listFor, go]);

  /* press-and-hold on UP / DOWN: repeats, then steps by whole degrees (like holding the real key) */
  const hold = useRef<{ t: number | null; n: number }>({ t: null, n: 0 });
  const stopHold = useCallback((): void => { if (hold.current.t) window.clearInterval(hold.current.t); hold.current = { t: null, n: 0 }; }, []);
  const startHold = useCallback((dir: 1 | -1): void => {
    if (!live) return;
    move(dir);
    stopHold();
    hold.current.t = window.setInterval(() => { hold.current.n += 1; if (hold.current.n > 4) move(dir, hold.current.n > 20); }, 120);
  }, [live, move, stopHold]);
  useEffect(() => stopHold, [stopHold]);

  const on = live && state.power;
  const faultLit = live && (telemetry.trip !== null && TRIP_WORD[telemetry.trip] !== null || state.locked);
  const L = lines();

  return (
    <div className={`kp kp-twlc`} data-on={on} aria-label={`${keypad.name} emulator`}>
      <div className="kp-twlc-title">Tempered Water Logic Control</div>
      <div className="kp-twlc-lights">
        <span className={on && state.mode === "cool" ? "lit cool" : ""}>COOL</span>
        <span className={on && state.mode === "heat" ? "lit heat" : ""}>HEAT</span>
        <span className={faultLit ? "lit fault" : ""}>FAULT</span>
      </div>
      <pre className={`kp-twlc-lcd ${live ? "" : "dim"} ${showingFault ? "blink" : ""}`} aria-live="polite">{(L.length ? L : ["", "", "", ""]).map((l) => pad(l)).join("\n")}</pre>
      {flash && <div className="kp-twlc-flash">{flash}</div>}
      <div className="kp-row">
        <button type="button" className="kp-btn" aria-label="UP" onPointerDown={() => startHold(1)} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}>▲</button>
        <button type="button" className="kp-btn" aria-label="DOWN" onPointerDown={() => startHold(-1)} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}>▼</button>
        <button type="button" className="kp-btn" aria-label="ENTER" onClick={() => { if (live) enter(); }}>ENTER</button>
        <button type="button" className="kp-btn" aria-label="BACK" onClick={() => { if (live) back(); }}>BACK</button>
      </div>
      <div className="kp-foot">
        <span>{keypad.name} · Cruisair</span>
        <span className="kp-plug kp-plug-rj11-6" title="rj11-6">6-pin</span>
      </div>
      {state.locked && <p className="kp-twlc-hint">Locked out after {LOCKOUT_AFTER} sustained shutdowns. Unlock: Parameter Setting → Stage 6 Cool 59.8 → Stage 6 Heat 98.2 → Chiller On/Off → Enter → Parameter Setting → Factory Setting → Enter. Fix the cause first.</p>}
    </div>
  );
}
