"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PROGRAM } from "@/lib/apprentice/program";
import { HOURS_PER_SESSION, PASS_PCT, SESSIONS_PER_MONTH } from "@/lib/apprentice/types";
import { normalizeTech } from "@/lib/tech-name";
import { getTech, setTech as saveTech, subscribeTech } from "@/lib/tech-identity";
import { MonthTest } from "./MonthTest";
import { ProgressTable } from "./ProgressTable";
import { chip, loadSubmissions, readLocal, writeLocal, type Submission } from "./store";
import { Worksheet } from "./Worksheet";

type Tab = "worksheet" | "test" | "progress";
const KEY_MONTH = "macm_apprentice_month";

export function ApprenticeProgram(): React.ReactElement {
  const [tech, setTech] = useState(() => getTech());
  useEffect(() => subscribeTech(() => setTech(getTech())), []);
  const [n, setN] = useState<number>(() => readLocal(KEY_MONTH, 1));
  const [tab, setTab] = useState<Tab>("worksheet");
  const [rows, setRows] = useState<Submission[]>([]);
  const [fromServer, setFromServer] = useState(true);

  const refresh = useCallback(() => {
    loadSubmissions().then((r) => { setRows(r.rows); setFromServer(r.fromServer); });
  }, []);
  useEffect(refresh, [refresh]);

  const month = PROGRAM.find((m) => m.n === n) ?? PROGRAM[0];
  const mine = useMemo(() => rows.filter((r) => normalizeTech(r.tech) === normalizeTech(tech)), [rows, tech]);
  const bestFor = (m: number): { score: number; total: number; at: number } | null =>
    mine
      .filter((r) => r.kind === "test" && r.month === m && r.total)
      .map((r) => ({ score: r.score ?? 0, total: r.total ?? 1, at: r.at }))
      .sort((a, b) => b.score / b.total - a.score / a.total)[0] ?? null;
  const worksheetAt = (m: number): number | null => mine.filter((r) => r.kind === "worksheet" && r.month === m).map((r) => r.at).sort((a, b) => b - a)[0] ?? null;

  const pickMonth = (m: number): void => { setN(m); writeLocal(KEY_MONTH, m); setTab("worksheet"); };
  const onTech = (v: string): void => { setTech(v); saveTech(v); };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">How it works</p>
            <p className="mt-1 max-w-2xl text-sm text-ink-soft">
              Twelve months. Each month has {SESSIONS_PER_MONTH} weekend sessions of {HOURS_PER_SESSION} hours: read the lesson, do the tasks, write your answers, turn the worksheet in. Then take the month&apos;s test. {PASS_PCT}% passes, retakes allowed.
            </p>
          </div>
          <label className="text-sm">
            <span className="block text-[11px] font-bold uppercase tracking-widest text-aqua">Your name</span>
            <input value={tech} onChange={(e) => onTech(e.target.value)} maxLength={40} placeholder="First name" className="mt-1 w-44 rounded-lg border border-line bg-surface-sunk px-3 py-2 text-sm text-ink outline-none focus:border-aqua" />
          </label>
        </div>

        <ol className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {PROGRAM.map((m) => {
            const best = bestFor(m.n);
            const ws = worksheetAt(m.n);
            const on = m.n === n;
            const ready = Boolean(m.sessions);
            return (
              <li key={m.n}>
                <button
                  type="button"
                  onClick={() => pickMonth(m.n)}
                  aria-pressed={on}
                  className={`w-full rounded-xl border p-3 text-left transition ${on ? "border-signal bg-signal/15" : "border-line bg-paper hover:border-line-strong"}`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Month {m.n}{ready ? "" : " · outline"}</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">{m.title}</p>
                  <p className="mt-1 text-[11px] text-muted">
                    {ws ? "Worksheet in" : "Worksheet —"} · {best ? `Test ${Math.round((best.score / best.total) * 100)}%` : "Test —"}
                  </p>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Month {month.n}</p>
        <h2 className="mt-1 text-2xl font-bold text-ink">{month.title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">{month.focus}</p>
        <ul className="mt-3 grid gap-1.5 text-sm text-ink-soft sm:grid-cols-2">
          {month.goals.map((g) => <li key={g} className="flex gap-2"><span className="text-aqua">✓</span>{g}</li>)}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          {([["worksheet", "Worksheet"], ["test", "Test"], ["progress", "Progress · all techs"]] as [Tab, string][]).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={chip(tab === id)}>{label}</button>
          ))}
        </div>
      </section>

      {tab === "worksheet" && <Worksheet key={month.n} month={month} tech={tech} submittedAt={worksheetAt(month.n)} onSubmitted={refresh} />}
      {tab === "test" && <MonthTest key={`${month.n}-${tech}`} month={month} tech={tech} best={bestFor(month.n)} onSubmitted={refresh} />}
      {tab === "progress" && <ProgressTable rows={rows} fromServer={fromServer} />}
    </div>
  );
}
