"use client";

import { useMemo, useState } from "react";
import type { Month, Question } from "@/lib/apprentice/types";
import { PASS_PCT } from "@/lib/apprentice/types";
import { submit } from "./store";

interface MonthTestProps {
  month: Month;
  tech: string;
  /** Best previous score for this tech + month */
  best: { score: number; total: number; at: number } | null;
  onSubmitted: () => void;
}

const LETTERS = ["A", "B", "C", "D", "E"];

/** Same order every time for one tech so a retake does not shuffle the paper under them. */
function seeded(qs: Question[], seed: string): Question[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [...qs].sort((a, b) => ((h ^ hash(a.id)) >>> 0) - ((h ^ hash(b.id)) >>> 0)).map((q) => shuffleChoices(q, h));
}

/** Choices move too, so the right answer is not always in the same slot. Deterministic per tech + question. */
function shuffleChoices(q: Question, seed: number): Question {
  const order = q.choices.map((_, i) => i).sort((a, b) => ((seed ^ hash(`${q.id}:${a}`)) >>> 0) - ((seed ^ hash(`${q.id}:${b}`)) >>> 0));
  return { ...q, choices: order.map((i) => q.choices[i]), answer: order.indexOf(q.answer) };
}
function hash(s: string): number {
  let h = 7;
  for (const c of s) h = (h * 131 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function MonthTest({ month, tech, best, onSubmitted }: MonthTestProps): React.ReactElement {
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [graded, setGraded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const questions = useMemo(() => (month.test ? seeded(month.test, `${tech}-${month.n}`) : []), [month, tech]);

  if (!month.test) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">This month&apos;s test is being written. It will cover:</p>
        <ul className="mt-3 space-y-1 text-sm text-ink-soft">
          {month.testTopics.map((t) => <li key={t}>· {t}</li>)}
        </ul>
        <p className="mt-3 text-xs text-muted">Pass mark is {PASS_PCT}%. Retakes are allowed; the best score counts.</p>
      </section>
    );
  }

  const total = questions.length;
  const answered = Object.keys(picks).length;
  const score = questions.filter((q) => picks[q.id] === q.answer).length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const passed = pct >= PASS_PCT;

  const onGrade = async (): Promise<void> => {
    if (!tech.trim()) { setMsg("Put your name in at the top first."); return; }
    setGraded(true);
    setBusy(true);
    const answers = Object.fromEntries(questions.map((q) => [q.id, String(picks[q.id] ?? "")]));
    const r = await submit({ tech: tech.trim(), month: month.n, kind: "test", answers, done: [], score, total });
    setBusy(false);
    setMsg(r.ok ? "Score saved on the shop server." : `Score not saved: ${r.error}`);
    if (r.ok) onSubmitted();
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold text-ink">Month {month.n} test · {total} questions</h3>
          <p className="text-xs text-muted">Pass mark {PASS_PCT}% · best score counts{best ? ` · your best ${Math.round((best.score / best.total) * 100)}% on ${new Date(best.at).toLocaleDateString()}` : ""}</p>
        </div>
        <p className="mt-1 text-sm text-muted">Pick one answer per question. When you grade it you see every answer with the reason, and the score is logged under your name.</p>
      </section>

      <ol className="space-y-3">
        {questions.map((q, i) => {
          const pick = picks[q.id];
          const right = graded && pick === q.answer;
          const wrong = graded && pick !== undefined && pick !== q.answer;
          return (
            <li key={q.id} className={`rounded-2xl border p-4 ${right ? "border-aqua/50 bg-aqua/10" : wrong ? "border-coral/50 bg-coral/10" : "border-line bg-surface"}`}>
              <p className="text-sm font-semibold text-ink"><span className="mr-2 text-muted">{i + 1}.</span>{q.q}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.choices.map((c, ci) => {
                  const on = pick === ci;
                  const isAns = graded && ci === q.answer;
                  return (
                    <button
                      key={ci}
                      type="button"
                      disabled={graded}
                      onClick={() => setPicks({ ...picks, [q.id]: ci })}
                      aria-pressed={on}
                      className={`rounded-xl border px-3 py-2 text-left text-sm transition ${isAns ? "border-aqua bg-aqua/20 text-ink" : on ? "border-signal bg-signal/20 text-ink" : "border-line bg-paper text-ink-soft hover:text-ink"} disabled:cursor-default`}
                    >
                      <span className="mr-2 font-bold text-muted">{LETTERS[ci]}</span>{c}
                    </button>
                  );
                })}
              </div>
              {graded && <p className="mt-3 text-xs leading-relaxed text-ink-soft"><span className="font-bold text-aqua">Why: </span>{q.why}</p>}
            </li>
          );
        })}
      </ol>

      <section className="rounded-2xl border border-line bg-surface p-5">
        {graded ? (
          <div>
            <p className={`text-xl font-bold ${passed ? "text-aqua" : "text-coral"}`}>{score} of {total} · {pct}% · {passed ? "Passed" : `Not yet — ${PASS_PCT}% to pass`}</p>
            <p className="mt-1 text-sm text-muted">{busy ? "Saving…" : msg}</p>
            {!passed && (
              <button type="button" onClick={() => { setPicks({}); setGraded(false); setMsg(null); }} className="mt-3 rounded-full border border-line bg-paper px-4 py-2 text-sm font-semibold text-ink-soft hover:text-ink">
                Read the reasons, then retake
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">{answered} of {total} answered</p>
            <button type="button" onClick={onGrade} disabled={answered < total} className="rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105 disabled:opacity-40">
              Grade my test
            </button>
          </div>
        )}
        {!graded && msg && <p className="mt-3 text-sm text-coral">{msg}</p>}
      </section>
    </div>
  );
}
