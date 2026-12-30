"use client";

import { useState } from "react";
import { PROGRAM } from "@/lib/apprentice/program";
import { PASS_PCT, TASK_LABEL, type Task } from "@/lib/apprentice/types";
import { normalizeTech } from "@/lib/tech-name";
import { fmtDate, type Submission } from "./store";

interface ProgressTableProps {
  rows: Submission[];
  fromServer: boolean;
}

interface Cell {
  worksheet: Submission | null;
  best: Submission | null;
}

function cells(rows: Submission[]): Map<string, Cell[]> {
  const by = new Map<string, Cell[]>();
  for (const r of rows) {
    const tech = normalizeTech(r.tech) || r.tech;
    const list = by.get(tech) ?? PROGRAM.map(() => ({ worksheet: null, best: null }));
    const c = list[r.month - 1];
    if (!c) continue;
    const next: Cell =
      r.kind === "worksheet"
        ? { ...c, worksheet: !c.worksheet || r.at > c.worksheet.at ? r : c.worksheet }
        : { ...c, best: !c.best || (r.score ?? 0) / (r.total || 1) >= (c.best.score ?? 0) / (c.best.total || 1) ? r : c.best };
    by.set(tech, list.map((x, i) => (i === r.month - 1 ? next : x)));
  }
  return by;
}

const tasksOf = (month: number): Task[] => PROGRAM.find((m) => m.n === month)?.sessions?.flatMap((s) => s.tasks) ?? [];
const pct = (s: Submission): number => Math.round(((s.score ?? 0) / (s.total || 1)) * 100);

export function ProgressTable({ rows, fromServer }: ProgressTableProps): React.ReactElement {
  const [open, setOpen] = useState<Submission | null>(null);
  const techs = [...cells(rows).entries()];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">
          {fromServer ? "Worksheets and test scores for every apprentice, saved on the shop server. Tap a worksheet to read the written answers." : "Shop server not reachable right now."}
        </p>
        {techs.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">Nothing turned in yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-muted">
                  <th className="py-2 pr-3">Tech</th>
                  {PROGRAM.map((m) => <th key={m.n} className="py-2 pr-2 text-center" title={m.title}>M{m.n}</th>)}
                </tr>
              </thead>
              <tbody>
                {techs.map(([tech, list]) => (
                  <tr key={tech} className="border-t border-line">
                    <td className="py-2 pr-3 font-semibold text-ink">{tech}</td>
                    {list.map((c, i) => (
                      <td key={i} className="py-2 pr-2 text-center">
                        {c.worksheet ? (
                          <button type="button" onClick={() => setOpen(c.worksheet)} className="block w-full rounded text-aqua hover:underline" title={`Worksheet ${fmtDate(c.worksheet.at)}`}>WS</button>
                        ) : (
                          <span className="block text-muted">·</span>
                        )}
                        {c.best ? (
                          <span className={`block font-bold ${pct(c.best) >= PASS_PCT ? "text-aqua" : "text-coral"}`} title={fmtDate(c.best.at)}>{pct(c.best)}%</span>
                        ) : (
                          <span className="block text-muted">·</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {open && (
        <section className="rounded-2xl border border-aqua/40 bg-surface p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-base font-bold text-ink">{open.tech} · Month {open.month} worksheet · {fmtDate(open.at)}</h3>
            <button type="button" onClick={() => setOpen(null)} className="text-xs font-semibold text-muted hover:text-ink">Close</button>
          </div>
          <p className="mt-1 text-xs text-muted">{open.done.length} of {tasksOf(open.month).length} tasks ticked off. Every task is listed; written answers and Service calls sit under theirs.</p>
          <div className="mt-4 space-y-4">
            {tasksOf(open.month).map((task) => {
              const ticked = open.done.includes(task.id);
              const text = (open.answers[task.id] ?? "").trim();
              return (
                <div key={task.id}>
                  <p className="text-xs font-semibold text-aqua">
                    <span className={`mr-2 ${ticked ? "text-aqua" : "text-coral"}`} aria-label={ticked ? "ticked" : "not ticked"}>{ticked ? "✓" : "✗"}</span>
                    <span className="mr-2 uppercase tracking-widest text-muted">{TASK_LABEL[task.kind]}</span>
                    {task.text}
                  </p>
                  {text ? (
                    <p className="mt-1 whitespace-pre-wrap pl-5 text-sm leading-relaxed text-ink-soft">{text}</p>
                  ) : task.prompt || task.calls ? (
                    <p className="mt-1 pl-5 text-xs italic text-muted">{task.calls ? "No Service calls turned in." : "No written answer."}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
