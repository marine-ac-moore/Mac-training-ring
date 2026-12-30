"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { IndexedSymptom } from "@/lib/knowledge";
import { getCategoriesFor, getAllSymptomsFor } from "@/lib/knowledge";
import { CategoryIcon, SearchIcon } from "./icons";
import { SymptomDetail } from "./SymptomDetail";
import { useLang, useT } from "./LangProvider";

function matches(symptom: IndexedSymptom, q: string): boolean {
  const haystack = [
    symptom.question,
    symptom.summary,
    symptom.categoryTitle,
    symptom.whenToCall,
    ...symptom.likelyCauses.map((c) => c.cause),
    ...symptom.relatedParts,
  ]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

export function Explorer(): React.ReactElement {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const t = useT();
  const { lang } = useLang();
  const categories = useMemo(() => getCategoriesFor(lang), [lang]);
  const symptoms = useMemo(() => getAllSymptomsFor(lang), [lang]);

  useEffect(() => {
    setMounted(true);
    // A worksheet link can open one category (?category=water-flow) or a search (?q=chiller).
    const params = new URLSearchParams(window.location.search);
    const cat = params.get("category");
    const q = params.get("q");
    if (cat && categories.some((c) => c.id === cat)) setActiveCategory(cat);
    if (q) setQuery(q);
    if (cat || q) requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [categories]);

  const filtered = useMemo(() => {
    return symptoms.filter((s) => {
      if (activeCategory && s.categoryId !== activeCategory) return false;
      if (query.trim() && !matches(s, query)) return false;
      return true;
    });
  }, [symptoms, activeCategory, query]);

  const pickCategory = (id: string) => {
    const next = activeCategory === id ? null : id;
    setActiveCategory(next);
    setQuery("");
    setOpenId(null);
    if (next) {
      requestAnimationFrame(() =>
        listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  };

  const countFor = (id: string) =>
    symptoms.filter((s) => s.categoryId === id).length;

  return (
    <section id="explore" className="scroll-mt-20">
      <div className="mx-auto max-w-4xl px-5 py-16 sm:py-24">
        {/* Heading */}
        <div className="mb-8 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">
              {t("tsLibrary")}
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                mounted ? "bg-aqua/15 text-aqua" : "bg-[var(--ovr-1)] text-muted"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${mounted ? "bg-aqua" : "bg-muted"}`}
              />
              {mounted ? t("tsInteractive") : t("tsLoading")}
            </span>
          </div>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">
            {t("tsHeading")}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft text-pretty">
            {t("tsIntro")}
          </p>
        </div>

        {/* Category grid — pick your problem area */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories.map((c) => {
            const Icon = CategoryIcon[c.id];
            const active = activeCategory === c.id;
            return (
              <button
                type="button"
                key={c.id}
                onClick={() => pickCategory(c.id)}
                aria-pressed={active}
                className={`accent-${c.accent} group relative overflow-hidden rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-[var(--c)] bg-[var(--ovr-2)] shadow-[var(--glow-aqua)]"
                    : "glass hover:border-[var(--c)]/60 hover:bg-[var(--ovr-1)]"
                }`}
              >
                <div
                  className={`mb-3 flex size-10 items-center justify-center rounded-xl border transition ${
                    active
                      ? "border-transparent bg-[var(--c)] text-onaccent"
                      : "border-[var(--hair)] bg-[var(--ovr-1)] text-[var(--c)]"
                  }`}
                >
                  {Icon && <Icon className="size-5" />}
                </div>
                <h3 className="text-sm font-bold leading-snug text-ink">
                  {c.shortTitle}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-snug text-muted">
                  {c.blurb}
                </p>
                <span className="mt-2 inline-block text-[11px] font-semibold text-[var(--c)]">
                  {countFor(c.id)} {countFor(c.id) === 1 ? "guide" : "guides"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search — floats at the top of the page while scrolling */}
        <div className="sticky top-16 z-30 mt-8 -mx-5 bg-[var(--paper)]/80 px-5 py-3 backdrop-blur-md">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value) setActiveCategory(null);
              }}
              placeholder={t("tsSearchPh")}
              aria-label={t("tsSearchPh")}
              className="glass w-full rounded-2xl py-4 pl-12 pr-4 text-[15px] text-ink shadow-[var(--shadow-card)] outline-none transition placeholder:text-muted focus:border-aqua"
            />
          </div>
        </div>

        {/* Active filter chip */}
        {(activeCategory || query) && (
          <div className="mt-4 flex items-center gap-3 text-sm text-ink-soft">
            <span>
              Showing{" "}
              <span className="font-semibold text-ink">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "result" : "results"}
              {activeCategory && (
                <>
                  {" "}
                  in{" "}
                  <span className="font-semibold text-aqua">
                    {categories.find((c) => c.id === activeCategory)?.shortTitle}
                  </span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveCategory(null);
                setQuery("");
                setOpenId(null);
              }}
              className="rounded-full border border-line-strong px-3 py-1 text-xs font-medium text-ink-soft transition hover:border-aqua hover:text-ink"
            >
              Clear
            </button>
          </div>
        )}

        {/* Accordion list */}
        <div ref={listRef} className="mt-5 space-y-3 scroll-mt-24">
          {filtered.length === 0 && (
            <p className="glass rounded-2xl border-dashed p-6 text-center text-sm text-muted">
              No matches. Try a different word, or ask the Tech Assistant.
            </p>
          )}

          {filtered.map((s) => {
            const Icon = CategoryIcon[s.categoryId];
            const isOpen = openId === s.id;
            return (
              <div
                key={s.id}
                className={`accent-${s.accent} overflow-hidden rounded-2xl border transition ${
                  isOpen
                    ? "border-[var(--c)]/60 bg-[var(--ovr-2)] shadow-[var(--glow-aqua)]"
                    : "glass hover:border-[var(--c)]/40"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : s.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-4 p-5 text-left"
                >
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl border transition ${
                      isOpen
                        ? "border-transparent bg-[var(--c)] text-onaccent"
                        : "border-[var(--hair)] bg-[var(--ovr-1)] text-[var(--c)]"
                    }`}
                  >
                    {Icon && <Icon className="size-6" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold leading-snug text-ink">
                      {s.question}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {s.categoryTitle}
                    </span>
                  </span>
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition-transform duration-300 ${
                      isOpen ? "rotate-45 bg-[var(--ovr-2)]" : ""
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
                  <div className="animate-rise border-t border-line px-5 pt-5 sm:px-6">
                    <SymptomDetail symptom={s} hideHeader />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
