"use client";

import { useMemo, useState } from "react";
import type { IndexedControl } from "@/lib/controls";
import { getControlsDataFor, getAllControlsFor } from "@/lib/controls";
import { SearchIcon } from "./icons";
import { useLang, useT } from "./LangProvider";

function matches(control: IndexedControl, q: string): boolean {
  const haystack = [
    control.name,
    control.brand,
    control.appliesTo,
    control.groupTitle,
    ...control.codes.flatMap((c) => [c.code, c.meaning, c.ownerCheck]),
  ]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

export function ControlsSection(): React.ReactElement {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const t = useT();
  const { lang } = useLang();
  const data = useMemo(() => getControlsDataFor(lang), [lang]);
  const controls = useMemo(() => getAllControlsFor(lang), [lang]);

  const filtered = useMemo(() => {
    if (!query.trim()) return controls;
    return controls.filter((c) => matches(c, query));
  }, [controls, query]);

  // Group the filtered controls back under their group titles, preserving order.
  const grouped = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, IndexedControl[]>();
    for (const c of filtered) {
      if (!map.has(c.groupTitle)) {
        map.set(c.groupTitle, []);
        order.push(c.groupTitle);
      }
      map.get(c.groupTitle)!.push(c);
    }
    return order.map((title) => ({ title, items: map.get(title)! }));
  }, [filtered]);

  return (
    <section id="controls" className="bg-tide scroll-mt-20">
      <div className="mx-auto max-w-4xl px-5 py-16 sm:py-24">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">
            {t("fcLibrary")}
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">
            {t("fcHeading")}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft text-pretty">
            {data.intro}
          </p>
        </div>

        {/* Search — floats at the top of the page while scrolling */}
        <div className="sticky top-16 z-30 mb-6 -mx-5 bg-[var(--paper)]/80 px-5 py-3 backdrop-blur-md">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("fcSearchPh")}
              aria-label={t("fcSearchPh")}
              className="glass w-full rounded-2xl py-4 pl-12 pr-4 text-[15px] text-ink shadow-[var(--shadow-card)] outline-none transition placeholder:text-muted focus:border-aqua"
            />
          </div>
        </div>

        {/* Grouped accordion of controls */}
        <div className="space-y-8">
          {grouped.length === 0 && (
            <p className="glass rounded-2xl border-dashed p-6 text-center text-sm text-muted">
              No control or code matches that. Try the code letters, the brand, or
              call us — we&rsquo;ll read it with you.
            </p>
          )}

          {grouped.map((group) => (
            <div key={group.title}>
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
                {group.title}
              </h3>
              <div className="space-y-3">
                {group.items.map((c) => {
                  const isOpen = openId === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`accent-${c.accent} overflow-hidden rounded-2xl border transition ${
                        isOpen
                          ? "border-[var(--c)] shadow-[var(--shadow-float)]"
                          : "glass shadow-[var(--shadow-card)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : c.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center gap-4 p-5 text-left"
                      >
                        <span
                          className={`flex size-11 shrink-0 items-center justify-center rounded-xl border text-sm font-bold transition ${
                            isOpen
                              ? "border-transparent bg-[var(--c-deep)] text-onaccent"
                              : "border-[var(--hair)] bg-[var(--ovr-1)] text-[var(--c)]"
                          }`}
                        >
                          {c.codes.length}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-semibold leading-snug text-ink">
                            {c.name}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {c.brand} · {c.appliesTo}
                          </span>
                        </span>
                        <span
                          className={`flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition-transform duration-300 ${
                            isOpen ? "rotate-45" : ""
                          }`}
                          aria-hidden
                        >
                          <svg viewBox="0 0 24 24" className="size-4" fill="none">
                            <path
                              d="M12 5v14M5 12h14"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                        </span>
                      </button>

                      {isOpen && (
                        <div className="animate-rise border-t border-line px-5 pb-5 pt-4 sm:px-6">
                          <ul className="space-y-2.5">
                            {c.codes.map((fc, i) => (
                              <li
                                key={i}
                                className="rounded-xl border border-line bg-[var(--ovr-soft)] p-4"
                              >
                                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                  <span className="rounded-md bg-[var(--c-deep)] px-2 py-0.5 font-mono text-xs font-bold text-onaccent">
                                    {fc.code}
                                  </span>
                                  <span className="text-sm font-semibold text-ink">
                                    {fc.meaning}
                                  </span>
                                </div>
                                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft text-pretty">
                                  {fc.ownerCheck}
                                </p>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-4 rounded-xl border border-signal/30 bg-signal/10 p-4">
                            <p className="text-xs font-bold uppercase tracking-wide text-signal-deep">
                              Reset / lockout
                            </p>
                            <p className="mt-1 text-sm leading-relaxed text-ink-soft text-pretty">
                              {c.reset}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Honest coverage gaps */}
        {data.needsManual.length > 0 && (
          <div className="mt-12 rounded-2xl border border-line bg-[var(--ovr-soft)] p-6">
            <h3 className="text-sm font-bold text-ink">
              Brands we service but don&rsquo;t have codes for yet
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted text-pretty">
              We only publish codes we can verify against a factory manual. These
              we service in person — codes will be added as we get the manuals.
            </p>
            <ul className="mt-4 space-y-2">
              {data.needsManual.map((m) => (
                <li key={m.brand} className="text-sm text-ink-soft text-pretty">
                  <span className="font-semibold text-ink">{m.brand}</span> —{" "}
                  {m.note}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
