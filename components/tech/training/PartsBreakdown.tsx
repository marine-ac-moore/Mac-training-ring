"use client";

import { useMemo, useState } from "react";
import { Gallery } from "./Gallery";
import { PARTS_GUIDE_NAME, partsPage, partsPagesFor, type PartsPage } from "@/lib/training/parts";
import type { UnitModel } from "@/lib/training/types";

interface PartsBreakdownProps {
  unit: UnitModel;
}

const isPart = (c: string): boolean => /\b\d{9}\b/.test(c);

function RowsTable({ rows, filter }: { rows: string[][]; filter: string }): React.ReactElement | null {
  const q = filter.trim().toLowerCase();
  const shown = q ? rows.filter((r) => r.some((c) => c.toLowerCase().includes(q))) : rows;
  if (!shown.length) return null;
  const width = Math.max(...shown.map((r) => r.length));
  return (
    <table className="w-full text-left text-[11px] leading-snug">
      <tbody>
        {shown.map((r, i) => {
          const head = r.length > 1 && !r.some(isPart) && r.length === width;
          return (
            <tr key={`${i}-${r.join("|")}`} className={`border-t border-line ${head ? "bg-surface-sunk font-semibold text-ink" : "text-ink-soft"}`}>
              {r.map((c, j) => (
                <td key={j} className={`py-0.5 pr-3 align-top ${isPart(c) ? "font-mono text-ink" : ""} ${j === 0 ? "whitespace-nowrap" : ""}`}>{c}</td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function PageBlock({ page, filter }: { page: PartsPage; filter: string }): React.ReactElement {
  const [showRows, setShowRows] = useState(false);
  const hasRows = page.left.length + page.right.length > 0;
  return (
    <div className="rounded-lg border border-line bg-surface-sunk p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-ink">{page.title}</p>
        <p className="text-[10px] text-muted">guide pages {page.printed}</p>
      </div>
      <div className="mt-2"><Gallery diagrams={page.images} title="Open the page: table on the left, exploded diagram on the right" wide /></div>
      {hasRows && (
        <button type="button" onClick={() => setShowRows((v) => !v)} className="mt-2 text-xs font-semibold text-aqua">
          {showRows || filter ? "Hide" : "Show"} the part numbers as text
        </button>
      )}
      {(showRows || filter) && hasRows && (
        <div className="mt-2 grid gap-3 lg:grid-cols-2">
          {page.left.length > 0 && <div className="overflow-x-auto"><RowsTable rows={page.left} filter={filter} /></div>}
          {page.right.length > 0 && <div className="overflow-x-auto"><RowsTable rows={page.right} filter={filter} /></div>}
        </div>
      )}
    </div>
  );
}

export function PartsBreakdown({ unit }: PartsBreakdownProps): React.ReactElement | null {
  const [filter, setFilter] = useState("");
  const pages = useMemo(() => partsPagesFor(unit).map(partsPage).filter((p): p is PartsPage => p !== null), [unit]);
  if (!pages.length) {
    return (
      <section aria-label="Replacement parts" className="rounded-xl border border-line-strong bg-surface p-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Replacement parts</p>
        <p className="mt-1 text-sm text-ink-soft">{unit.brand} {unit.model} is not in the {PARTS_GUIDE_NAME}. Use the plate and the manual on the NAS for part numbers.</p>
      </section>
    );
  }
  return (
    <section aria-label="Replacement parts" className="rounded-xl border border-line-strong bg-surface p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Replacement parts · {unit.brand} {unit.model}</p>
          <p className="mt-1 text-xs text-muted">{PARTS_GUIDE_NAME}. Pages rendered from the PDF; the text rows are parsed from it, so check a number against the page image before you order.</p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          Find a part
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="blower, 298002029, cap…" autoComplete="off" className="w-48 rounded-md border border-line bg-paper px-2 py-1 text-sm text-ink" />
        </label>
      </div>
      <div className="mt-3 grid gap-3">
        {pages.map((p) => <PageBlock key={p.n} page={p} filter={filter} />)}
      </div>
    </section>
  );
}
