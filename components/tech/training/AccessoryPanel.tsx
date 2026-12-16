"use client";

import { useState } from "react";
import { EDC_NOTES, PUMPS, PUMP_RULES, R454B_RULES, SOFT_STARTS, SOFT_START_RULES, softStartFor } from "@/lib/training/accessories";
import type { UnitModel } from "@/lib/training/types";
import { Gallery } from "./Gallery";
import { PUMP_PAGES, partsPage } from "@/lib/training/parts";

interface AccessoryPanelProps {
  unit: UnitModel;
  voltageIndex: number;
}

type Tab = "softstart" | "pumps" | "r454b" | "edc";

const TABS: readonly { id: Tab; label: string }[] = [
  { id: "softstart", label: "SmartStart III" },
  { id: "pumps", label: "Seawater & loop pumps" },
  { id: "r454b", label: "R-454B rules" },
  { id: "edc", label: "Engine-driven (EDC)" },
];

const chip = (on: boolean): string =>
  `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${on ? "border-signal bg-signal text-onaccent" : "border-line bg-paper text-ink-soft hover:text-ink"}`;

function Rules({ items }: { items: readonly string[] }): React.ReactElement {
  return (
    <ul className="grid gap-1.5 text-xs leading-relaxed text-ink-soft sm:grid-cols-2">
      {items.map((n) => (
        <li key={n} className="flex gap-2">
          <span className="mt-1.5 size-1 shrink-0 rounded-full bg-aqua" />
          {n}
        </li>
      ))}
    </ul>
  );
}

function SoftStartTab({ unit, voltageIndex }: AccessoryPanelProps): React.ReactElement {
  const v = unit.voltages[voltageIndex] ?? unit.voltages[0];
  const r = softStartFor(v);
  return (
    <div>
      <div className={`rounded-lg border p-3 ${r.pick ? "border-aqua/50 bg-aqua/10" : "border-line bg-surface-sunk"}`}>
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">For this unit · {unit.model} at {v.v} V</p>
        <p className="mt-1 text-sm font-bold text-ink">{r.pick ? `${r.pick.model} · part ${r.pick.part}` : "No SmartStart III match"}</p>
        <p className="text-xs text-ink-soft">{r.why}</p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-[10px] uppercase tracking-wider text-muted">
            <tr><th className="py-1 pr-3">Model</th><th className="py-1 pr-3">Volts</th><th className="py-1 pr-3">LRA band</th><th className="py-1 pr-3">Max FLA</th><th className="py-1 pr-3">BTU guide</th><th className="py-1 pr-3">Part (legacy)</th></tr>
          </thead>
          <tbody className="text-ink-soft">
            {SOFT_STARTS.map((s) => (
              <tr key={s.id} className={`border-t border-line ${r.pick?.id === s.id ? "font-semibold text-ink" : ""}`}>
                <td className="py-1 pr-3">{s.model}</td><td className="py-1 pr-3">{s.volts}</td><td className="py-1 pr-3">{s.lraMin}–{s.lraMax} A</td><td className="py-1 pr-3">{s.maxFla} A</td><td className="py-1 pr-3">{s.btu}</td><td className="py-1 pr-3">{s.part} ({s.legacy})</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3"><Rules items={SOFT_START_RULES} /></div>
      <p className="mt-2 text-[10px] text-muted">Source: SmartStart III leaflet, Dometic parts guide, FN 336-E18 / 300-F10 / 309-A11 / FTK 2016-12-15 (NAS: Manuals/Dometic website Dec 2026).</p>
    </div>
  );
}

function PumpsTab({ unit }: { unit: UnitModel }): React.ReactElement {
  const [family, setFamily] = useState<"MagDrive PM" | "PML / PMA">("MagDrive PM");
  const gpm = unit.pumpGpm ?? unit.loopGpm;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">This unit wants about <b className="text-ink">{gpm ? `${gpm} gpm` : "see plate"}</b> of seawater.</span>
        <button type="button" onClick={() => setFamily("MagDrive PM")} className={chip(family === "MagDrive PM")}>MagDrive PM (mag-drive, sealless)</button>
        <button type="button" onClick={() => setFamily("PML / PMA")} className={chip(family === "PML / PMA")}>PML / PMA (single-unit pumps)</button>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-[10px] uppercase tracking-wider text-muted">
            <tr><th className="py-1 pr-3">Model</th><th className="py-1 pr-3">Volts</th><th className="py-1 pr-3">Amps 60 Hz</th><th className="py-1 pr-3">Flow / head</th><th className="py-1 pr-3">In / out</th><th className="py-1 pr-3">Wear kit · wet end</th><th className="py-1 pr-3">Part</th></tr>
          </thead>
          <tbody className="text-ink-soft">
            {PUMPS.filter((p) => p.family === family).map((p) => (
              <tr key={p.id} className="border-t border-line align-top">
                <td className="py-1 pr-3 font-semibold text-ink">{p.model}{p.phase === 3 ? " 3Ø" : ""}</td><td className="py-1 pr-3">{p.volts}</td><td className="py-1 pr-3">{p.amps}</td><td className="py-1 pr-3">{p.flow}</td><td className="py-1 pr-3">{p.inlet ? `${p.inlet} / ${p.outlet}` : "—"}</td><td className="py-1 pr-3">{p.wearKit ?? "—"}{p.wetEnd ? ` · ${p.wetEnd}` : ""}</td><td className="py-1 pr-3">{p.part}{p.note ? <span className="block text-[10px] text-muted">{p.note}</span> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3"><Rules items={PUMP_RULES} /></div>
      <div className="mt-3"><Gallery diagrams={PUMP_PAGES.flatMap((n) => partsPage(n)?.images ?? [])} title="2026 parts guide — pumps, pump packages, wear kits, thru-hulls" wide /></div>
      <figure className="mt-3 overflow-hidden rounded-xl border border-line-strong bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- factory leaflet */}
        <img src="/training/magdrive.jpg" alt="Dometic MagDrive pump leaflet" className="mx-auto block max-h-64 object-contain" />
        <figcaption className="bg-surface-sunk px-3 py-1 text-[11px] text-muted">Dometic MagDrive leaflet · full curves and the PM-series IOM 4445104449 are on the NAS</figcaption>
      </figure>
    </div>
  );
}

export function AccessoryPanel({ unit, voltageIndex }: AccessoryPanelProps): React.ReactElement {
  const [tab, setTab] = useState<Tab>(unit.refrigerant === "454B" ? "r454b" : "softstart");
  return (
    <section aria-label="Pumps, soft starters and refrigerant rules" className="rounded-xl border border-line-strong bg-surface p-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={chip(tab === t.id)}>
            {t.label}{t.id === "r454b" && unit.refrigerant === "454B" ? " · this unit" : ""}
          </button>
        ))}
      </div>
      <div className="mt-4">
        {tab === "softstart" && <SoftStartTab unit={unit} voltageIndex={voltageIndex} />}
        {tab === "pumps" && <PumpsTab unit={unit} />}
        {tab === "r454b" && (
          <div>
            <p className="mb-2 text-sm text-ink-soft">
              {unit.refrigerant === "454B" ? <><b className="text-ink">{unit.model}</b> runs on R-454B. These rules apply to every job on it.</> : <>This unit is on {unit.refrigerant === "410A" ? "R-410A" : unit.refrigerant}. The new Dometic G-series (GT, GTX, GVTX) is R-454B and shows up on new boats now.</>}
            </p>
            <Rules items={R454B_RULES} />
            <p className="mt-2 text-[10px] text-muted">Source: Dometic self-contained IOM 4445103976 INT24 2025-05 (A2L warnings), G-Series R-454B page, GTX / GT leaflets, R-454B PT chart on the NAS.</p>
          </div>
        )}
        {tab === "edc" && (
          <div>
            <Rules items={EDC_NOTES} />
            <p className="mt-2 text-[10px] text-muted">Source: dometic.com EDC System listings 9610001666 / 9610002528 (Dec 2026).</p>
          </div>
        )}
      </div>
    </section>
  );
}
