"use client";

import { REFRIGERANTS } from "@/lib/training/refrigerants";
import { voltageLabel } from "@/lib/training/sim-spec";
import type { UnitModel } from "@/lib/training/types";

interface SpecPlateProps {
  unit: UnitModel;
  voltageIndex: number;
}

const METERING: Record<UnitModel["metering"], string> = { captube: "Capillary tube", txv: "Thermal expansion valve", eev: "Electronic expansion valve", cpv: "Constant-pressure (automatic expansion) valve" };
const COMP: Record<UnitModel["compressor"], string> = { rotary: "Rotary", scroll: "Scroll", reciprocating: "Reciprocating", variable: "Variable-speed (inverter)", dc: "DC" };

function Cell({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <div className="rounded-md bg-surface-sunk px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</p>
      <p className="font-mono text-sm text-ink">{value}</p>
    </div>
  );
}

export function SpecPlate({ unit, voltageIndex }: SpecPlateProps): React.ReactElement {
  const v = unit.voltages[voltageIndex] ?? unit.voltages[0];
  return (
    <section aria-label="Data plate" className="rounded-xl border border-line-strong bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Data plate</p>
          <h2 className="text-lg font-bold text-ink">
            {unit.brand} {unit.model}
            <span className="ml-2 text-sm font-normal text-muted">{unit.family}</span>
          </h2>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${unit.verified ? "border-aqua text-aqua" : "border-signal-deep text-signal-deep"}`}>
          {unit.verified ? "Factory numbers" : "Typical numbers — verify on plate"}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Cell label="Capacity" value={`${unit.btu.toLocaleString()} BTU/h`} />
        <Cell label="Supply" value={voltageLabel(v)} />
        <Cell label="FLA cool / heat" value={`${v.fla} A${v.flaHeat ? ` / ${v.flaHeat} A` : ""}`} />
        <Cell label="LRA · breaker" value={`${v.lra ? `${v.lra} A` : "—"} · ${v.breaker} A`} />
        <Cell label="Refrigerant" value={REFRIGERANTS[unit.refrigerant].name} />
        <Cell label="Metering" value={METERING[unit.metering]} />
        <Cell label="Compressor" value={COMP[unit.compressor]} />
        {unit.pumpGpm && <Cell label="Seawater" value={`${unit.pumpGpm} GPM`} />}
        {unit.loopGpm && <Cell label="Loop flow" value={`${unit.loopGpm} GPM`} />}
        {unit.dims && <Cell label="Size" value={unit.dims} />}
        <Cell label="Controls" value={unit.controls.join(" · ")} />
      </div>
      <ul className="mt-3 grid gap-1.5 text-sm text-ink-soft sm:grid-cols-2">
        {unit.notes.map((n) => (
          <li key={n} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-aqua" />
            <span className="leading-relaxed">{n}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-muted">Source: {unit.source}</p>
    </section>
  );
}
