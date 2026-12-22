"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ActivityEvent } from "@/lib/activity-log";
import { EVENT_LABEL, summarize, toCsv, toVisits } from "@/lib/activity-sessions";

const PIN_KEY = "macm_admin_pin";
type View = "techs" | "visits" | "timeline";
const RANGES: [number, string][] = [[7, "7 days"], [30, "30 days"], [90, "90 days"], [0, "All"]];

const when = (at: number): string => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const mins = (ms: number): string => {
  const m = Math.max(1, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};
const chip = (on: boolean): string => `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${on ? "border-signal bg-signal text-onaccent" : "border-line bg-paper text-ink-soft hover:text-ink"}`;
const th = "py-2 pr-3 text-left text-[11px] font-bold uppercase tracking-wide text-muted";
const td = "py-2 pr-3 align-top";

export function ActivityAdmin(): React.ReactElement {
  const [pin, setPin] = useState("");
  const [entered, setEntered] = useState("");
  const [events, setEvents] = useState<ActivityEvent[] | null>(null);
  const [loadedAt, setLoadedAt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("techs");
  const [tech, setTech] = useState("");
  const [days, setDays] = useState(30);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async (p: string) => {
    setError(null);
    try {
      const res = await fetch("/api/tech/activity", { headers: { "x-admin-pin": p }, cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; events?: ActivityEvent[]; error?: string };
      if (!res.ok || !data.success) {
        if (res.status === 401) sessionStorage.removeItem(PIN_KEY);
        setEvents(null);
        setError(data.error ?? `HTTP ${res.status}`);
        return;
      }
      setPin(p);
      sessionStorage.setItem(PIN_KEY, p);
      setEvents(data.events ?? []);
      setLoadedAt(Date.now());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not reach the server");
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(PIN_KEY);
    if (!saved) return;
    const t = setTimeout(() => void load(saved), 0);
    return () => clearTimeout(t);
  }, [load]);

  const filtered = useMemo(() => {
    if (!events) return [];
    const since = days ? loadedAt - days * 86400000 : 0;
    const needle = q.trim().toLowerCase();
    return events.filter((e) => e.at >= since && (!tech || e.tech === tech) && (!needle || `${e.event} ${e.path} ${e.detail}`.toLowerCase().includes(needle)));
  }, [events, days, tech, q, loadedAt]);
  const techs = useMemo(() => [...new Set((events ?? []).map((e) => e.tech))].sort(), [events]);
  const summary = useMemo(() => summarize(filtered), [filtered]);
  const visits = useMemo(() => toVisits(filtered), [filtered]);

  const exportCsv = (): void => {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `portal-usage-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (!pin || !events) {
    return (
      <section className="rounded-2xl border border-line bg-paper p-6">
        <h2 className="text-lg font-bold text-ink">Shop only</h2>
        <p className="mt-1 text-sm text-muted">Enter the admin PIN to see who has been in the portal and what they did.</p>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void load(entered.trim());
          }}
        >
          <input value={entered} onChange={(e) => setEntered(e.target.value)} type="password" inputMode="numeric" autoComplete="off" placeholder="PIN" className="w-40 rounded-lg border border-line bg-surface-sunk px-3 py-2 text-sm text-ink outline-none focus:border-aqua" />
          <button type="submit" className="rounded-full bg-signal px-5 py-2 text-sm font-bold text-onaccent">Open</button>
        </form>
        {error && <p className="mt-3 text-sm text-coral">{error}</p>}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {([["techs", "By tech"], ["visits", "Visits"], ["timeline", "Timeline"]] as [View, string][]).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setView(id)} aria-pressed={view === id} className={chip(view === id)}>{label}</button>
        ))}
        <span className="mx-2 h-5 w-px bg-line" />
        {RANGES.map(([d, label]) => (
          <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d} className={chip(days === d)}>{label}</button>
        ))}
        <select value={tech} onChange={(e) => setTech(e.target.value)} className="rounded-lg border border-line bg-surface-sunk px-2 py-1.5 text-xs text-ink">
          <option value="">Every tech</option>
          {techs.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events" className="w-44 rounded-lg border border-line bg-surface-sunk px-3 py-1.5 text-xs text-ink outline-none focus:border-aqua" />
        <button type="button" onClick={exportCsv} className="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-ink-soft hover:text-ink">Export CSV</button>
        <button type="button" onClick={() => void load(pin)} className="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-ink-soft hover:text-ink">Refresh</button>
        <span className="text-xs text-muted">{filtered.length} events</span>
      </div>

      {view === "techs" && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-paper p-4">
          <table className="w-full text-sm">
            <thead><tr>{["Tech", "Visits", "Time in portal", "Last seen", "Pages", "Service calls", "Worksheets", "Tests", "Assistant"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {summary.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-muted">Nothing logged in this range.</td></tr>}
              {summary.map((s) => (
                <tr key={s.tech} className="border-t border-line">
                  <td className={`${td} font-semibold text-ink`}>{s.tech}</td>
                  <td className={td}>{s.visits}</td>
                  <td className={td}>{mins(s.minutes * 60000)}</td>
                  <td className={td}>{when(s.lastSeen)}</td>
                  <td className={td}>{s.pages}</td>
                  <td className={td}>{s.serviceCalls ? `${s.serviceCorrect} of ${s.serviceCalls} right` : "—"}</td>
                  <td className={td}>{s.worksheets || "—"}</td>
                  <td className={td}>{s.tests || "—"}</td>
                  <td className={td}>{s.assistant || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === "visits" && (
        <div className="space-y-2">
          {visits.length === 0 && <p className="rounded-2xl border border-line bg-paper p-6 text-center text-sm text-muted">No visits in this range.</p>}
          {visits.slice(0, 300).map((v) => {
            const id = `${v.tech}-${v.start}`;
            return (
              <details key={id} open={open === id} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open ? id : null)} className="rounded-2xl border border-line bg-paper px-4 py-3">
                <summary className="cursor-pointer text-sm text-ink">
                  <span className="font-semibold">{v.tech}</span> · {when(v.start)} · {mins(v.end - v.start)} · {v.events.length} actions
                </summary>
                <ol className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-ink-soft">
                  {v.events.map((e, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="w-16 shrink-0 text-muted">{new Date(e.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
                      <span className="w-40 shrink-0 font-semibold">{EVENT_LABEL[e.event] ?? e.event}</span>
                      <span className="break-words">{e.event === "page" ? e.path : e.detail || e.path}</span>
                    </li>
                  ))}
                </ol>
              </details>
            );
          })}
        </div>
      )}

      {view === "timeline" && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-paper p-4">
          <table className="w-full text-xs">
            <thead><tr>{["Time", "Tech", "What", "Where / detail"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {[...filtered].sort((a, b) => b.at - a.at).slice(0, 500).map((e, i) => (
                <tr key={i} className="border-t border-line">
                  <td className={`${td} whitespace-nowrap text-muted`}>{when(e.at)}</td>
                  <td className={`${td} font-semibold text-ink`}>{e.tech}</td>
                  <td className={td}>{EVENT_LABEL[e.event] ?? e.event}</td>
                  <td className={`${td} break-words text-ink-soft`}>{e.event === "page" ? e.path : `${e.detail}${e.detail ? " · " : ""}${e.path}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
