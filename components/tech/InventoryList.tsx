"use client";

import { useEffect, useMemo, useState } from "react";

type Location = "edgar" | "brandon" | "shop";

interface Part {
  id: string;
  name: string;
  aliases: string[];
  unit: string;
  par: Record<Location, number>;
  onHand: Record<Location, number>;
}

const TABS: { id: Location; label: string }[] = [
  { id: "edgar", label: "Edgar's truck" },
  { id: "brandon", label: "Brandon's truck" },
  { id: "shop", label: "Shop" },
];

function statusColor(onHand: number, par: number): string {
  if (onHand <= 0) return "text-coral";
  if (onHand < par) return "text-signal-deep";
  return "text-aqua";
}

export function InventoryList(): React.ReactElement {
  const [parts, setParts] = useState<Part[]>([]);
  const [tab, setTab] = useState<Location>(() => {
    try {
      const t = localStorage.getItem("macm_tech");
      return t === "brandon" ? "brandon" : "edgar";
    } catch {
      return "edgar";
    }
  });
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tech/inventory")
      .then((r) => r.json())
      .then((d) => setParts(d.parts ?? []))
      .catch(() => setParts([]));
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle
      ? parts.filter(
          (p) =>
            p.name.toLowerCase().includes(needle) ||
            p.aliases.some((a) => a.toLowerCase().includes(needle)),
        )
      : parts;
    // low stock floats to the top
    return [...list].sort(
      (a, b) => a.onHand[tab] / (a.par[tab] || 1) - b.onHand[tab] / (b.par[tab] || 1),
    );
  }, [parts, q, tab]);

  const restockCount = parts.filter((p) => p.onHand[tab] < p.par[tab]).length;

  async function bump(part: Part, delta: number): Promise<void> {
    setBusyId(part.id);
    try {
      const by = localStorage.getItem("macm_tech") || "unknown";
      const resp = await fetch("/api/tech/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partId: part.id, location: tab, delta, by }),
      });
      const data = await resp.json();
      if (data.ok) {
        setParts((prev) => prev.map((p) => (p.id === part.id ? data.part : p)));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? "bg-signal text-onaccent" : "border border-line bg-paper text-ink-soft"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <input
        className="w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-aqua/50"
        placeholder="Search parts… (410, impeller, barnacle…)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <p className="text-xs text-muted">
        {restockCount > 0
          ? `${restockCount} item(s) below par ${tab === "shop" ? "at the shop" : "on this truck"} — shown first.`
          : "Everything at or above par."}
      </p>

      <ul className="flex flex-col gap-2">
        {filtered.map((p) => {
          const on = p.onHand[tab];
          const par = p.par[tab];
          return (
            <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line bg-paper p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                <p className="text-xs text-muted">
                  <span className={`font-bold ${statusColor(on, par)}`}>{on}</span>
                  {" / "}
                  {par} {p.unit}
                  {on < par && <span className="ml-2 text-signal-deep">restock {par - on}</span>}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() => bump(p, -1)}
                  aria-label={`Used one ${p.name}`}
                  className="size-10 rounded-lg border border-line text-lg font-bold text-coral disabled:opacity-40"
                >
                  −
                </button>
                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() => bump(p, +1)}
                  aria-label={`Add one ${p.name}`}
                  className="size-10 rounded-lg border border-line text-lg font-bold text-aqua disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {filtered.length === 0 && (
        <p className="py-6 text-center text-sm text-muted">No parts match that search.</p>
      )}
    </div>
  );
}
