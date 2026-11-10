"use client";

import { BRANDS, SYSTEM_TYPES, brandsForKind, unitsFor } from "@/lib/training/units";
import { voltageLabel } from "@/lib/training/sim-spec";
import type { SystemKind, UnitModel } from "@/lib/training/types";

interface UnitPickerProps {
  unit: UnitModel;
  voltageIndex: number;
  techName: string;
  onKind: (kind: SystemKind) => void;
  onBrand: (brand: string) => void;
  onUnit: (id: string) => void;
  onVoltage: (index: number) => void;
  onTech: (name: string) => void;
}

const chip = (on: boolean): string =>
  `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${on ? "border-signal bg-signal text-onaccent" : "border-line bg-paper text-ink-soft hover:text-ink"}`;

export function UnitPicker({ unit, voltageIndex, techName, onKind, onBrand, onUnit, onVoltage, onTech }: UnitPickerProps): React.ReactElement {
  const brands = brandsForKind(unit.kind);
  const models = unitsFor(unit.kind, unit.brand);
  const brandInfo = BRANDS.find((b) => b.name === unit.brand);

  return (
    <section aria-label="Pick the unit" className="rounded-xl border border-line-strong bg-surface p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">1 · System type</p>
        <label className="flex items-center gap-2 text-xs text-muted">
          Tech
          <input
            value={techName}
            onChange={(e) => onTech(e.target.value)}
            placeholder="Your name"
            autoComplete="off"
            maxLength={40}
            className="w-36 rounded-md border border-line bg-paper px-2 py-1 text-sm text-ink"
          />
        </label>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {SYSTEM_TYPES.map((t) => {
          const on = t.kind === unit.kind;
          return (
            <button
              key={t.kind}
              type="button"
              onClick={() => onKind(t.kind)}
              aria-pressed={on}
              className={`rounded-lg border p-3 text-left transition ${on ? "border-signal bg-surface-sunk" : "border-line hover:border-line-strong"}`}
            >
              <p className="text-sm font-bold text-ink">{t.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t.blurb}</p>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-[11px] font-bold uppercase tracking-widest text-aqua">2 · Brand</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {brands.map((b) => (
          <button key={b.id} type="button" onClick={() => onBrand(b.name)} aria-pressed={b.name === unit.brand} className={chip(b.name === unit.brand)}>
            {b.name}
          </button>
        ))}
      </div>
      {brandInfo && <p className="mt-1.5 text-xs text-muted">{brandInfo.blurb}</p>}

      <p className="mt-4 text-[11px] font-bold uppercase tracking-widest text-aqua">3 · Model</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {models.map((m) => (
          <button key={m.id} type="button" onClick={() => onUnit(m.id)} aria-pressed={m.id === unit.id} className={chip(m.id === unit.id)} title={m.family}>
            {m.model}
            <span className="ml-1.5 font-normal opacity-70">{(m.btu / 1000).toFixed(m.btu % 1000 ? 1 : 0)}K</span>
          </button>
        ))}
      </div>

      {unit.voltages.length > 1 && (
        <>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-widest text-aqua">4 · Voltage on this boat</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {unit.voltages.map((v, i) => (
              <button key={voltageLabel(v)} type="button" onClick={() => onVoltage(i)} aria-pressed={i === voltageIndex} className={chip(i === voltageIndex)}>
                {voltageLabel(v)}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
