"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Month, Task, TaskLink } from "@/lib/apprentice/types";
import { HOURS_PER_SESSION, TASK_LABEL } from "@/lib/apprentice/types";
import { callsForTask, callsSummary, loadRigCalls, type RigCall } from "./rig-calls";
import { RigCalls } from "./RigCalls";
import { draftKey, EMPTY_DRAFT, readLocal, submit, writeLocal, type Draft } from "./store";

interface WorksheetProps {
  month: Month;
  tech: string;
  /** Latest worksheet submission for this tech + month, if any */
  submittedAt: number | null;
  onSubmitted: () => void;
}

const KIND_COLOR: Record<Task["kind"], string> = {
  read: "text-ice",
  rig: "text-aqua",
  shop: "text-signal-deep",
  write: "text-ocean-bright",
  study: "text-ice",
};

/** Older tasks carry one `href`; newer ones name every page they send the tech to. */
const linksOf = (t: Task): TaskLink[] => t.links ?? (t.href ? [{ label: "Open", href: t.href }] : []);

const sum = (tasks: Task[]): number => tasks.reduce((a, t) => a + t.min, 0);
const hours = (min: number): string => `${Math.round((min / 60) * 10) / 10} h`;

export function Worksheet({ month, tech, submittedAt, onSubmitted }: WorksheetProps): React.ReactElement {
  const [draft, setDraft] = useState<Draft>(() => readLocal(draftKey(month.n), EMPTY_DRAFT));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [rig, setRig] = useState<{ rows: RigCall[]; fromServer: boolean }>({ rows: [], fromServer: true });

  // Service calls live on the shop server; re-read them whenever the tech comes back to this page from the rig.
  const refreshRig = useCallback(() => { void loadRigCalls().then(setRig); }, []);
  useEffect(() => {
    refreshRig();
    const onShow = (): void => { if (document.visibilityState === "visible") refreshRig(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", refreshRig);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", refreshRig);
    };
  }, [refreshRig]);
  const callsOf = (t: Task): RigCall[] => (t.calls ? callsForTask(rig.rows, tech, t.calls) : []);
  const callsMet = (t: Task): boolean => !t.calls || callsOf(t).length >= t.calls.n;

  const update = (next: Draft): void => {
    setDraft(next);
    writeLocal(draftKey(month.n), next);
  };
  const toggle = (id: string): void => update({ ...draft, done: draft.done.includes(id) ? draft.done.filter((d) => d !== id) : [...draft.done, id] });
  const answer = (id: string, text: string): void => update({ ...draft, answers: { ...draft.answers, [id]: text } });

  if (!month.sessions) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">This month&apos;s worksheet is being written. Here is what the two weekends will cover.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {month.outline.map((topics, i) => (
            <div key={i} className="rounded-xl border border-line bg-paper p-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Weekend {i + 1} · {HOURS_PER_SESSION} hours</p>
              <ul className="mt-2 space-y-1 text-sm text-ink-soft">
                {topics.map((t) => <li key={t}>· {t}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const tasks = month.sessions.flatMap((s) => s.tasks);
  const writes = tasks.filter((t) => t.prompt);
  const doneCount = tasks.filter((t) => draft.done.includes(t.id)).length;
  const answered = writes.filter((t) => (draft.answers[t.id] ?? "").trim().length > 20).length;
  const ready = doneCount === tasks.length && answered === writes.length;

  const onSubmit = async (): Promise<void> => {
    if (!tech.trim()) { setMsg("Put your name in at the top first."); return; }
    setBusy(true);
    // Service calls are turned in alongside the written answers so they read on the Progress tab.
    const callAnswers = Object.fromEntries(tasks.filter((t) => t.calls).map((t) => [t.id, callsSummary(callsOf(t))]));
    const r = await submit({ tech: tech.trim(), month: month.n, kind: "worksheet", answers: { ...draft.answers, ...callAnswers }, done: draft.done });
    setBusy(false);
    setMsg(r.ok ? "Worksheet turned in. Mr. Moore can read your answers on the Progress tab." : `Not saved: ${r.error}`);
    if (r.ok) onSubmitted();
  };

  return (
    <div className="space-y-6">
      {month.sessions.map((s) => (
        <section key={s.id} className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">{s.when} · about {hours(sum(s.tasks))}</p>
          <h3 className="mt-1 text-lg font-bold text-ink">{s.title}</h3>
          <details className="mt-3 group">
            <summary className="cursor-pointer text-sm font-semibold text-ink-soft hover:text-ink">Read this first ({s.lesson.length} short paragraphs)</summary>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
              {s.lesson.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </details>
          <ol className="mt-4 space-y-3">
            {s.tasks.map((t) => {
              const on = draft.done.includes(t.id);
              const unlocked = on || callsMet(t);
              return (
                <li key={t.id} className={`rounded-xl border p-3 transition ${on ? "border-aqua/40 bg-aqua/10" : "border-line bg-paper"}`}>
                  <label className={`flex items-start gap-3 ${unlocked ? "cursor-pointer" : "cursor-not-allowed"}`}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={!unlocked}
                      onChange={() => toggle(t.id)}
                      title={unlocked ? undefined : `Unlocks once your ${t.calls?.n} ${t.calls?.sim} calls show below`}
                      className="mt-1 size-4 accent-[var(--aqua)] disabled:opacity-40"
                    />
                    <span className="flex-1 text-sm text-ink">
                      <span className={`mr-2 text-[11px] font-bold uppercase tracking-widest ${KIND_COLOR[t.kind]}`}>{TASK_LABEL[t.kind]} · {t.min} min</span>
                      {t.text}
                    </span>
                  </label>
                  {linksOf(t).length > 0 && (
                    <nav aria-label="Pages for this task" className="mt-2 flex flex-wrap gap-1.5 pl-7">
                      {linksOf(t).map((l) => (
                        <Link key={l.href + l.label} href={l.href} className="rounded-full border border-aqua/40 bg-aqua/10 px-2.5 py-1 text-[11px] font-semibold text-aqua transition hover:bg-aqua/20">
                          {l.label} →
                        </Link>
                      ))}
                    </nav>
                  )}
                  {t.calls && <RigCalls need={t.calls} calls={callsOf(t)} tech={tech} fromServer={rig.fromServer} />}
                  {t.prompt && (
                    <div className="mt-3 pl-7">
                      <p className="text-xs text-muted">{t.prompt}</p>
                      <textarea
                        value={draft.answers[t.id] ?? ""}
                        onChange={(e) => answer(t.id, e.target.value)}
                        rows={4}
                        maxLength={4000}
                        placeholder="Your answer, in your own words…"
                        className="mt-2 w-full rounded-lg border border-line bg-surface-sunk p-2.5 text-sm text-ink outline-none focus:border-aqua"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">{doneCount} of {tasks.length} tasks done · {answered} of {writes.length} written answers</p>
            <p className="text-xs text-muted">
              {submittedAt ? `Last turned in ${new Date(submittedAt).toLocaleDateString()}. You can turn it in again after changes.` : "Saved on this device as you go. Turn it in when both weekends are done."}
            </p>
          </div>
          <button
            type="button"
            onClick={onSubmit}
            disabled={busy || !ready}
            className="rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105 disabled:opacity-40"
          >
            {busy ? "Saving…" : "Turn in worksheet"}
          </button>
        </div>
        {msg && <p className="mt-3 text-sm text-ink-soft">{msg}</p>}
      </section>
    </div>
  );
}
