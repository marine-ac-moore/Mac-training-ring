import type { IndexedSymptom } from "@/lib/knowledge";
import { LikelihoodBadge } from "./LikelihoodBadge";

interface SymptomDetailProps {
  symptom: IndexedSymptom;
  hideHeader?: boolean;
}

function StepList({ items, variant }: { items: string[]; variant: "check" | "repair" }): React.ReactElement {
  return (
    <ol className="space-y-2.5">
      {items.map((step, i) => (
        <li key={i} className="flex gap-3">
          <span
            className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              variant === "check" ? "bg-aqua/20 text-aqua" : "bg-[var(--ovr-2)] text-ink-soft"
            }`}
          >
            {i + 1}
          </span>
          <span className="text-sm leading-relaxed text-ink-soft text-pretty">{step}</span>
        </li>
      ))}
    </ol>
  );
}

export function SymptomDetail({ symptom, hideHeader = false }: SymptomDetailProps): React.ReactElement {
  return (
    <article className={`accent-${symptom.accent}`}>
      {!hideHeader && (
        <header className="border-b border-line pb-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--c-deep)]">{symptom.categoryTitle}</p>
          <h2 className="font-[family-name:var(--font-display)] text-2xl leading-tight text-ink text-balance sm:text-3xl">{symptom.question}</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft text-pretty">{symptom.summary}</p>
        </header>
      )}

      {hideHeader && <p className="mb-5 max-w-2xl text-[15px] leading-relaxed text-ink-soft text-pretty">{symptom.summary}</p>}

      <section className={hideHeader ? "pb-6" : "py-6"}>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">What&apos;s usually behind it (from the job history)</h3>
        <ul className="space-y-2">
          {symptom.likelyCauses.map((c, i) => (
            <li key={i} className="flex items-start justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3">
              <span className="text-sm leading-relaxed text-ink text-pretty">{c.cause}</span>
              <LikelihoodBadge likelihood={c.likelihood} />
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-aqua/30 bg-aqua/[0.08] p-5 sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-aqua">
          <span className="flex size-6 items-center justify-center rounded-full bg-aqua/25 text-xs text-aqua">✓</span>
          Checks, in order
        </h3>
        <StepList items={symptom.checkYourself} variant="check" />
        <p className="mt-5 border-t border-aqua/20 pt-4 text-[13px] leading-relaxed text-ink-soft text-pretty">
          <span className="font-semibold text-aqua">Write it down.</span> Readings, what you found and what you changed go on the paperwork. That write-up is the invoice.
        </p>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-surface-sunk p-5 sm:p-6">
        <h3 className="mb-4 text-sm font-bold text-ink">The repair</h3>
        <StepList items={symptom.whatWeDo} variant="repair" />
      </section>

      {symptom.whenToCall.trim() && (
        <section className="mt-4 flex gap-3 rounded-2xl border border-signal/35 bg-signal/10 p-5">
          <span className="text-xl leading-none" aria-hidden>📞</span>
          <div>
            <h3 className="text-sm font-bold text-signal-deep">When to call Mr. Moore</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft text-pretty">{symptom.whenToCall}</p>
          </div>
        </section>
      )}

      {symptom.relatedParts.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Related parts &amp; components</h3>
          <div className="flex flex-wrap gap-2">
            {symptom.relatedParts.map((part) => (
              <span key={part} className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-soft">{part}</span>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
