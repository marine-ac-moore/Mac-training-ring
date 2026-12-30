"use client";

import { useEffect, useState } from "react";
import type { CoreQuestion } from "@/lib/epa608/core-bank";
import { drawPaper, newSeed, PAPER_SIZE, PASS_COUNT, type DrawnQuestion } from "@/lib/epa608/draw";
import { getTech, subscribeTech, track } from "@/lib/tech-identity";

const LETTERS = ["A", "B", "C", "D"];

interface Epa608PracticeProps {
  bank: readonly CoreQuestion[];
  title: string;
  blurb: string;
  /** Section name for the usage log, e.g. "Core" */
  label: string;
}

/** A 25-question paper, drawn fresh on every load: different questions, wording and answer order. */
export function Epa608Practice({ bank, title, blurb, label }: Epa608PracticeProps): React.ReactElement {
  const [seed, setSeed] = useState<number>(newSeed);
  const [paper, setPaper] = useState<DrawnQuestion[]>(() => drawPaper(bank, seed));
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [graded, setGraded] = useState(false);
  const [tech, setTech] = useState(() => getTech());
  useEffect(() => subscribeTech(() => setTech(getTech())), []);

  const fresh = (): void => {
    const s = newSeed();
    setSeed(s);
    setPaper(drawPaper(bank, s));
    setPicks({});
    setGraded(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const total = paper.length;
  const answered = Object.keys(picks).length;
  const score = paper.filter((q) => picks[q.id] === q.answer).length;
  const passed = score >= PASS_COUNT;

  const grade = (): void => {
    setGraded(true);
    track("epa-practice", `${label} practice: ${score} of ${total}${passed ? " · pass" : " · not yet"}`);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-ink">{title} · {PAPER_SIZE} questions</h2>
          <p className="text-xs text-muted">Pass mark {PASS_COUNT} of {PAPER_SIZE}, the same as the real exam{tech ? ` · ${tech}` : ""}</p>
        </div>
        <p className="mt-1 text-sm text-muted">
          {blurb} Every load draws a new paper from a bank of {bank.length} questions: different questions, each asked a different way, answers in a different order. Grade it to see every answer with the reason, then draw a new one.
        </p>
        <p className="mt-1 text-[11px] text-muted" aria-label="paper id">Paper {seed.toString(16)}</p>
      </section>

      <ol className="space-y-3" aria-label="Questions">
        {paper.map((q, i) => {
          const pick = picks[q.id];
          const right = graded && pick === q.answer;
          const wrong = graded && pick !== undefined && pick !== q.answer;
          return (
            <li key={`${seed}-${q.id}`} className={`rounded-2xl border p-4 ${right ? "border-aqua/50 bg-aqua/10" : wrong ? "border-coral/50 bg-coral/10" : "border-line bg-surface"}`}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{q.topic}</p>
              <p className="mt-1 text-sm font-semibold text-ink"><span className="mr-2 text-muted">{i + 1}.</span>{q.q}</p>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={`text-xl font-bold ${passed ? "text-aqua" : "text-coral"}`}>{score} of {total} · {passed ? "Pass" : `Not yet, ${PASS_COUNT} needed`}</p>
            <button type="button" onClick={fresh} className="rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105">
              New paper
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">{answered} of {total} answered</p>
            <div className="flex gap-2">
              <button type="button" onClick={fresh} className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-semibold text-ink-soft hover:text-ink">New paper</button>
              <button type="button" onClick={grade} disabled={answered < total} className="rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105 disabled:opacity-40">
                Grade my test
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
