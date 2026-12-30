"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import "./training.css";
import { RIG_MARKUP } from "./rig-markup";
import { UnitPicker } from "./UnitPicker";
import { UnitVisual } from "./UnitVisual";
import { SpecPlate } from "./SpecPlate";
import { ControlPanel } from "./ControlPanel";
import { AccessoryPanel } from "./AccessoryPanel";
import { PartsBreakdown } from "./PartsBreakdown";
import { boardsFor, defaultControls, findBoard, findKeypad, keypadsFor } from "@/lib/training/controls";
import { mountRig, type RigHandle } from "@/lib/training/rig";
import { DEFAULT_UNIT_ID, UNITS, brandsForKind, findUnit, unitsFor } from "@/lib/training/units";
import type { SystemKind, UnitModel } from "@/lib/training/types";
import { getTech, setTech, subscribeTech, track } from "@/lib/tech-identity";

const KEY_UNIT = "macm_training_unit";
const KEY_VOLT = "macm_training_volt";
const KEY_BOARD = "macm_training_board";
const KEY_KEYPAD = "macm_training_keypad";

/** A worksheet link may name the unit (?unit=dometic-gtx16); otherwise the last unit used on this device. */
function unitInit(): UnitModel {
  const fromUrl = findUnit(new URLSearchParams(window.location.search).get("unit"));
  return fromUrl ?? findUnit(readLocal(KEY_UNIT, DEFAULT_UNIT_ID)) ?? UNITS[0];
}

/** The rig mounts after load, so a #control-box / #accessories / #parts / #sim link scrolls once it exists. */
function scrollToHash(): void {
  const id = window.location.hash.slice(1);
  if (!id) return;
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
}

function readLocal(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* fine without memory */
  }
}

/** The engine owns everything inside this root; React renders it exactly once. */
const RigMount = memo(function RigMount({ rootRef }: { rootRef: React.RefObject<HTMLDivElement | null> }): React.ReactElement {
  return <div ref={rootRef} className="trig" dangerouslySetInnerHTML={{ __html: RIG_MARKUP }} />;
});

export function TrainingRig(): React.ReactElement {
  // Client-only component (loaded with ssr:false), so lazy initializers may read localStorage.
  const [unit, setUnit] = useState<UnitModel>(unitInit);
  const [voltageIndex, setVoltageIndex] = useState(() => {
    const vi = Number(readLocal(KEY_VOLT, "0"));
    return Number.isFinite(vi) && vi >= 0 ? vi : 0;
  });
  const [techName, setTechName] = useState(() => getTech());
  useEffect(() => subscribeTech(() => setTechName(getTech())), []);
  const [boardId, setBoardId] = useState(() => {
    const u = unitInit(), saved = findBoard(readLocal(KEY_BOARD, ""));
    return saved && boardsFor(u.kind).includes(saved) ? saved.id : defaultControls(u.brand, u.kind, u.controls).board;
  });
  const [keypadId, setKeypadId] = useState(() => {
    const u = unitInit(), saved = findKeypad(readLocal(KEY_KEYPAD, ""));
    return saved && keypadsFor(u.kind).includes(saved) ? saved.id : defaultControls(u.brand, u.kind, u.controls).keypad;
  });
  const [adapterId, setAdapterId] = useState<string | null>(null);
  const [pumpRelayId, setPumpRelayId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<RigHandle | null>(null);
  const techRef = useRef("");

  useEffect(() => {
    techRef.current = techName;
  }, [techName]);

  useEffect(() => {
    if (!rootRef.current) return;
    const v = unit.voltages[voltageIndex] ?? unit.voltages[0];
    if (!rigRef.current) {
      rigRef.current = mountRig({ root: rootRef.current, unit, voltage: v, techName: () => techRef.current });
    } else {
      rigRef.current.setUnit(unit, v);
    }
    writeLocal(KEY_UNIT, unit.id);
    track("rig-unit", `${unit.brand} ${unit.model}`);
    writeLocal(KEY_VOLT, String(voltageIndex));
  }, [unit, voltageIndex]);

  useEffect(() => () => { rigRef.current?.destroy(); rigRef.current = null; }, []);
  useEffect(scrollToHash, []);

  const pick = useCallback((u: UnitModel | undefined) => {
    if (!u) return;
    setUnit(u);
    setVoltageIndex(0);
    const d = defaultControls(u.brand, u.kind, u.controls);
    setBoardId(d.board);
    setKeypadId(d.keypad);
    setAdapterId(null);
  }, []);
  const onBoard = useCallback((id: string) => { setBoardId(id); setAdapterId(null); writeLocal(KEY_BOARD, id); }, []);
  const onKeypad = useCallback((id: string) => { setKeypadId(id); setAdapterId(null); writeLocal(KEY_KEYPAD, id); }, []);

  const onKind = useCallback((kind: SystemKind) => {
    const brand = brandsForKind(kind)[0];
    pick(brand ? unitsFor(kind, brand.name)[0] : undefined);
  }, [pick]);

  const onBrand = useCallback((brand: string) => pick(unitsFor(unit.kind, brand)[0]), [pick, unit.kind]);
  const onUnit = useCallback((id: string) => pick(findUnit(id)), [pick]);
  const onTech = useCallback((name: string) => { setTechName(name); setTech(name); }, []);

  return (
    <div className="flex flex-col gap-5">
      <UnitPicker unit={unit} voltageIndex={voltageIndex} techName={techName} onKind={onKind} onBrand={onBrand} onUnit={onUnit} onVoltage={setVoltageIndex} onTech={onTech} />
      <section aria-label="What the unit looks like" className="flex flex-col gap-3">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">What you&apos;re looking at</p>
        <UnitVisual unit={unit} />
      </section>
      <SpecPlate unit={unit} voltageIndex={voltageIndex} />
      <div id="parts" className="scroll-mt-20">
        <PartsBreakdown unit={unit} />
      </div>
      <section id="control-box" aria-label="Control box" className="scroll-mt-20">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-aqua">Control box, keypad and pump relay</p>
        <ControlPanel kind={unit.kind} boardId={boardId} keypadId={keypadId} adapterId={adapterId} pumpRelayId={pumpRelayId} onBoard={onBoard} onKeypad={onKeypad} onAdapter={setAdapterId} onPumpRelay={setPumpRelayId} />
      </section>
      <section id="accessories" aria-label="Pumps, soft starters and refrigerant rules" className="scroll-mt-20">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-aqua">Pumps, SmartStart and R-454B</p>
        <AccessoryPanel unit={unit} voltageIndex={voltageIndex} />
      </section>
      <section id="sim" aria-label="Simulator" className="scroll-mt-20">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-aqua">Hands on · {unit.brand} {unit.model}</p>
        <RigMount rootRef={rootRef} />
      </section>
    </div>
  );
}
