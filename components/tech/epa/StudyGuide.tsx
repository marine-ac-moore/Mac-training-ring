"use client";

import { GUIDE, GUIDE_PARTS } from "@/lib/epa608/guide";

const PART_COLOR: Record<string, string> = { Core: "text-aqua", "Type I": "text-ice", "Type II": "text-signal-deep", "Type III": "text-ocean-bright", Exam: "text-coral" };

/** The study guide: Core in full, the three types in brief, and what instructors drill. */
export function StudyGuide(): React.ReactElement {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">
          Written from the EPA Core outline and 40 CFR 82 Subpart F. The Core section is the one everyone sits and the one most people fail by rushing. Read a section, then take the practice test; every paper is a fresh draw.
        </p>
        <nav aria-label="Guide sections" className="mt-3 flex flex-wrap gap-1.5">
          {GUIDE.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft hover:text-ink">{s.title}</a>
          ))}
        </nav>
      </section>
      {GUIDE_PARTS.map((part) => (
        <div key={part} className="space-y-3">
          <h2 className={`text-[11px] font-bold uppercase tracking-widest ${PART_COLOR[part]}`}>{part}</h2>
          {GUIDE.filter((s) => s.part === part).map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-20 rounded-2xl border border-line bg-surface p-5">
              <h3 className="text-lg font-bold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.lead}</p>
              <ul className="mt-3 space-y-2">
                {s.points.map((p, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-ink-soft"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-aqua" />{p}</li>
                ))}
              </ul>
              {s.drill && (
                <div className="mt-4 rounded-xl border border-signal/40 bg-signal/10 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-signal-deep">Drill this</p>
                  <ul className="mt-1.5 space-y-1">
                    {s.drill.map((d, i) => <li key={i} className="text-sm font-semibold text-ink">{d}</li>)}
                  </ul>
                </div>
              )}
            </section>
          ))}
        </div>
      ))}
    </div>
  );
}
