"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Keypad as KeypadDef } from "@/lib/training/controls";
import { bus, type ControlState, type Link, type Telemetry } from "@/lib/training/control-bus";
import { TwlcKeypad } from "./TwlcKeypad";

interface KeypadProps {
  keypad: KeypadDef;
}

type Action = "power" | "mode" | "up" | "down" | "fan";

const MODE_LABEL: Record<ControlState["mode"], string> = { auto: "AUTO", cool: "COOL", heat: "HEAT", fan: "FAN" };

function useBus(): { state: ControlState; telemetry: Telemetry; link: Link } {
  const [, tick] = useState(0);
  useEffect(() => bus.subscribe(() => tick((n) => n + 1)), []);
  return { state: bus.state, telemetry: bus.telemetry, link: bus.link };
}

function act(a: Action, showSet: () => void): void {
  const s = bus.state;
  if (a === "power") bus.setState({ power: !s.power });
  if (!bus.state.power && a !== "power") return;
  if (a === "up") { bus.setState({ setpoint: Math.min(99, s.setpoint + 1) }); showSet(); }
  if (a === "down") { bus.setState({ setpoint: Math.max(55, s.setpoint - 1) }); showSet(); }
  if (a === "mode") { const order: ControlState["mode"][] = ["auto", "cool", "heat", "fan"]; bus.setState({ mode: order[(order.indexOf(s.mode) + 1) % order.length] }); }
  if (a === "fan") { if (s.fanAuto) bus.setState({ fanAuto: false, fanSpeed: 1 }); else if (s.fanSpeed >= 6) bus.setState({ fanAuto: true }); else bus.setState({ fanSpeed: s.fanSpeed + 1 }); }
}

/** What the display shows right now, given the link and the unit. */
function readout(k: KeypadDef, state: ControlState, t: Telemetry, link: Link, showingSet: boolean): { text: string; dim: boolean; blink: boolean } {
  if (link.status === "nofit") return { text: "", dim: true, blink: false };
  if (link.status === "nocomms") return { text: k.style === "passportio" || k.style === "elite" ? "---" : k.style.startsWith("smx") || k.style === "qht" || k.style === "q3" ? "--" : "no comm", dim: false, blink: true };
  if (!state.power && bus.source !== "bench") return { text: k.style === "smx2" || k.style === "smxir" ? "OFF" : "", dim: true, blink: false };
  if (t.fault) return { text: k.faultWords[t.fault], dim: false, blink: true };
  if (showingSet) return { text: String(state.setpoint), dim: false, blink: false };
  return { text: String(Math.round(t.cabin)), dim: false, blink: false };
}

function Btn({ label, onClick, cls = "" }: { label: string; onClick: () => void; cls?: string }): React.ReactElement {
  return (
    <button type="button" className={`kp-btn ${cls}`} onClick={onClick} aria-label={label}>
      {label}
    </button>
  );
}

export function Keypad({ keypad }: KeypadProps): React.ReactElement {
  if (keypad.style === "twlc") return <TwlcKeypad keypad={keypad} />;
  return <StandardKeypad keypad={keypad} />;
}

function StandardKeypad({ keypad }: KeypadProps): React.ReactElement {
  const { state, telemetry, link } = useBus();
  const [showingSet, setShowingSet] = useState(false);
  const timer = useRef<number | null>(null);
  const showSet = useCallback((): void => {
    setShowingSet(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShowingSet(false), 2500);
  }, []);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const live = link.status === "ok" || link.status === "adapter" || link.status === "cycling";
  const r = readout(keypad, state, telemetry, link, showingSet);
  const on = live && (state.power || bus.source === "bench");
  const fan = state.fanAuto ? "A" : String(state.fanSpeed);
  const st = keypad.style;
  const family = st.startsWith("smx") || st === "qht" || st === "q3" ? "cruisair" : st === "passport" || st === "passport2" || st === "passportio" ? "passport" : st === "elite" ? "elite" : st === "idea" ? "idea" : "touch";
  const click = useCallback((a: Action) => (): void => { if (!live) return; act(a, showSet); }, [live, showSet]);

  return (
    <div className={`kp kp-${family} kp-${st}`} data-on={on} aria-label={`${keypad.name} emulator`}>
      <div className="kp-brand">{keypad.maker === "Cruisair" ? "Cruisair" : keypad.maker === "Marine Air" ? "Marine Air Systems" : keypad.maker === "Condaria" ? "CONDARIA · IDEA" : "DOMETIC"}</div>
      <div className={`kp-lcd ${r.dim ? "dim" : ""} ${r.blink ? "blink" : ""}`}>
        <span className="kp-digits">{r.text || " "}</span>
        {on && !t_isFault(telemetry) && <span className="kp-unit">°F</span>}
        {on && family !== "touch" && (
          <span className="kp-icons">
            <i className={state.mode === "auto" ? "lit" : ""}>AUTO</i>
            <i className={telemetry.calling && (state.mode === "cool" || state.mode === "auto") && telemetry.cabin > state.setpoint ? "lit" : ""}>❄</i>
            <i className={telemetry.calling && (state.mode === "heat" || state.mode === "auto") && telemetry.cabin < state.setpoint ? "lit" : ""}>☼</i>
            <i className="lit">FAN {fan}</i>
          </span>
        )}
        {on && family === "touch" && (
          <span className="kp-touchrow">
            <span>{MODE_LABEL[state.mode]}</span>
            <span>Set {state.setpoint}°</span>
            <span>Fan {state.fanAuto ? "Auto" : state.fanSpeed}</span>
            <span className={telemetry.running ? "lit" : ""}>{telemetry.running ? "Compressor on" : telemetry.calling ? "Calling" : "Idle"}</span>
          </span>
        )}
      </div>
      <div className="kp-row">
        {family === "cruisair" && (<>
          <Btn label="POWER" onClick={click("power")} />
          <Btn label="MODE" onClick={click("mode")} />
          <Btn label="▲" onClick={click("up")} />
          <Btn label="▼" onClick={click("down")} />
          <Btn label="FAN" onClick={click("fan")} />
        </>)}
        {family === "passport" && (<>
          <Btn label="⏻" onClick={click("power")} cls="kp-power" />
          <Btn label="✣" onClick={click("fan")} />
          <Btn label="▼" onClick={click("down")} cls="kp-cold" />
          <Btn label="▲" onClick={click("up")} cls="kp-hot" />
        </>)}
        {family === "elite" && (<>
          <Btn label="⏻" onClick={click("power")} cls="kp-power" />
          <Btn label="▲" onClick={click("up")} />
          <Btn label="▼" onClick={click("down")} />
          <Btn label="✣" onClick={click("fan")} />
          <Btn label="MODE" onClick={click("mode")} />
        </>)}
        {(family === "touch" || family === "idea") && (<>
          <Btn label="⏻" onClick={click("power")} cls="kp-power" />
          <Btn label="−" onClick={click("down")} />
          <Btn label="+" onClick={click("up")} />
          <Btn label="Mode" onClick={click("mode")} />
          <Btn label="Fan" onClick={click("fan")} />
        </>)}
      </div>
      <div className="kp-foot">
        <span>{keypad.name}</span>
        <span className={`kp-plug kp-plug-${keypad.connector}`} title={keypad.connector}>{keypad.connector === "rj11-6" ? "6-pin" : keypad.connector === "rj45-8" ? "8-pin" : "bus"}</span>
      </div>
    </div>
  );
}

const t_isFault = (t: Telemetry): boolean => t.fault !== null;
