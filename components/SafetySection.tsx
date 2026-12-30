"use client";

import { getSafetyFor } from "@/lib/knowledge";
import { useLang } from "./LangProvider";

const LEVEL_STYLES: Record<
  string,
  { ring: string; chip: string; label: string }
> = {
  danger: {
    ring: "border-coral/40",
    chip: "bg-coral/15 text-coral",
    label: "Danger",
  },
  warning: {
    ring: "border-signal/45",
    chip: "bg-signal/20 text-signal-deep",
    label: "Warning",
  },
};

export function SafetySection(): React.ReactElement {
  const { lang } = useLang();
  const safety = getSafetyFor(lang);
  return (
    <section
      id="safety"
      aria-labelledby="safety-heading"
      className="scroll-mt-20 border-y border-line bg-[var(--ovr-soft)]"
    >
      <div className="mx-auto max-w-5xl px-5 py-16 sm:py-20">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-coral/12 text-3xl"
            aria-hidden
          >
            ⚠️
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-coral">
              Shop rules — every job
            </p>
            <h2
              id="safety-heading"
              className="mt-1.5 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl"
            >
              {safety.headline}
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft text-pretty">
              {safety.intro}
            </p>
          </div>
        </div>

        {/* Core rule — the loudest line on the page */}
        <div className="mt-8 rounded-2xl border-2 border-coral/45 bg-coral/8 p-5 sm:p-6">
          <p className="text-base font-semibold leading-relaxed text-ink text-pretty">
            {safety.coreRule}
          </p>
        </div>

        {/* General rules */}
        <div id="before-you-touch" className="mt-10 scroll-mt-20">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-ink">
            Before you touch anything
          </h3>
          <ul className="space-y-2.5">
            {safety.generalRules.map((rule, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-xl border border-line bg-surface-sunk px-4 py-3"
              >
                <span
                  className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-aqua/15 text-xs font-bold text-aqua"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <span className="text-sm leading-relaxed text-ink-soft text-pretty">
                  {rule}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Hazard cards */}
        <div id="hazards" className="mt-10 scroll-mt-20">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-ink">
            Know the hazards
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {safety.hazards.map((h) => {
              const s = LEVEL_STYLES[h.level] ?? LEVEL_STYLES.warning;
              return (
                <div
                  key={h.title}
                  className={`rounded-2xl border-l-4 bg-surface p-5 shadow-[var(--shadow-card)] ${s.ring}`}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${s.chip}`}
                    >
                      {s.label}
                    </span>
                    <h4 className="text-sm font-bold text-ink">{h.title}</h4>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-soft text-pretty">
                    {h.warning}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Do not attempt + Emergency, side by side */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-coral/30 bg-coral/6 p-6">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-coral">
              <span aria-hidden>🚫</span> Hard rules, even for a tech
            </h3>
            <ul className="space-y-2.5">
              {safety.doNotAttempt.map((item, i) => (
                <li
                  key={i}
                  className="flex gap-2.5 text-sm leading-relaxed text-ink text-pretty"
                >
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-coral" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-surface-sunk p-6">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
              <span aria-hidden>🆘</span> In an emergency
            </h3>
            <dl className="space-y-3">
              {safety.emergency.map((e, i) => (
                <div key={i}>
                  <dt className="text-sm font-semibold text-ink">
                    {e.situation}
                  </dt>
                  <dd className="mt-0.5 text-sm leading-relaxed text-ink-soft text-pretty">
                    {e.action}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Legal disclaimer */}
        <div className="mt-10 rounded-2xl border border-line-strong bg-surface-sunk p-6">
          <h3 className="mb-2 text-sm font-bold text-ink">
            {safety.legal.title}
          </h3>
          <p className="text-[13px] leading-relaxed text-muted text-pretty">
            {safety.legal.body}
          </p>
        </div>
      </div>
    </section>
  );
}
