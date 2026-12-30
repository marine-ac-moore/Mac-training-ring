"use client";

import { useEffect, useState } from "react";
import { CORE_BANK } from "@/lib/epa608/core-bank";
import { TYPE1_BANK } from "@/lib/epa608/type1-bank";
import { TYPE2_BANK } from "@/lib/epa608/type2-bank";
import { TYPE3_BANK } from "@/lib/epa608/type3-bank";
import { chip } from "@/components/tech/apprentice/store";
import { Epa608Practice } from "./Epa608Practice";
import { StudyGuide } from "./StudyGuide";

type Tab = "guide" | "book" | "core" | "type1" | "type2" | "type3";
const TABS: [Tab, string][] = [["guide", "Study guide"], ["book", "The book"], ["core", "Core practice test"], ["type1", "Type I practice test"], ["type2", "Type II practice test"], ["type3", "Type III practice test"]];

/** The EPA 608 manual Mr. Moore put on the NAS, served through the manuals route. */
export const BOOK_PATH = "Manuals/EPA-Section-608-Type-1-Open-Book-Manual-EN_Rev.1.1.pdf";
const BOOK_URL = `/api/tech/manual?p=${encodeURIComponent(BOOK_PATH)}`;

const tabFromUrl = (): Tab => {
  const t = new URLSearchParams(window.location.search).get("tab");
  return TABS.some(([id]) => id === t) ? (t as Tab) : "guide";
};

export function Epa608Hub(): React.ReactElement {
  const [tab, setTab] = useState<Tab>(tabFromUrl);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState(null, "", url);
  }, [tab]);

  return (
    <div className="space-y-5">
      <nav aria-label="EPA 608 sections" className="flex flex-wrap gap-2">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={chip(tab === id)}>{label}</button>
        ))}
      </nav>
      {tab === "guide" && <StudyGuide />}
      {tab === "book" && (
        <section className="space-y-3">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-lg font-bold text-ink">EPA Section 608 manual</h2>
            <p className="mt-1 text-sm text-muted">The full study manual, served from the shop NAS. It reads here on a phone, or open it full screen. Core is the first half; the Type I section follows.</p>
            <a href={BOOK_URL} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105">Open the book full screen →</a>
          </div>
          <iframe title="EPA Section 608 manual" src={BOOK_URL} className="h-[80vh] w-full rounded-2xl border border-line bg-paper" />
        </section>
      )}
      {tab === "core" && <Epa608Practice key="core" bank={CORE_BANK} title="Core practice test" blurb="The Core section everyone sits: ozone, the law, the three Rs, cylinders, safety, blends, oils, contamination and recovery." label="Core" />}
      {tab === "type1" && <Epa608Practice key="type1" bank={TYPE1_BANK} title="Type I practice test" blurb="Small appliances: the five-pound line, the 90 / 80 percent and 4-inch rules, piercing valves, passive recovery, flammable refrigerants and disposal." label="Type I" />}
      {tab === "type2" && <Epa608Practice key="type2" bank={TYPE2_BANK} title="Type II practice test" blurb="Medium-, high- and very-high-pressure appliances, the marine section: recovery levels, leak repair, equipment, technique and safety." label="Type II" />}
      {tab === "type3" && <Epa608Practice key="type3" bank={TYPE3_BANK} title="Type III practice test" blurb="Low-pressure chillers: vacuum operation, purge units, 25 mm Hg recovery, 10 psig tests, the 15 psig rupture disc, R-123 safety and charging." label="Type III" />}
    </div>
  );
}
