"use client";

import Link from "next/link";
import { WaveDivider } from "@/components/WaveDivider";
import { HeroAsk } from "@/components/HeroAsk";
import { AnchorMark } from "@/components/icons";
import { useT } from "@/components/LangProvider";
import { getMeta } from "@/lib/knowledge";
import { totalControlCount, totalCodeCount } from "@/lib/controls";

const TECH_TOOLS = [
  { href: "/tech", label: "Job paperwork", body: "Write the job up the way it bills: complaint, work done, parts, future work. Files to the calendar and the NAS." },
  { href: "/tech/training", label: "Training Rig", body: "Every unit we service on a bench: gauges, meter, water side, control boxes and keypads. Mystery faults scored per tech." },
  { href: "/tech/apprentice", label: "Apprentice Program", body: "Twelve months, two weekends a month, a test every month. Seawater basics to chiller refits." },
  { href: "/tech/inventory", label: "Truck & shop inventory", body: "What's on your truck and in the shop. Parts on your paperwork come off automatically." },
  { href: "/tech/photos", label: "Boat photos", body: "Photos straight to the boat's folder on the NAS." },
  { href: "/tech/assistant", label: "Tech Assistant", body: "Full-depth answers grounded in the 294-manual library. It can file your paperwork too." },
] as const;

export default function Home() {
  const t = useT();
  const meta = getMeta();
  const brand = meta.business.split("—")[0].trim();

  const stats = [
    { value: meta.totalJobs.toLocaleString(), label: t("statJobs") },
    { value: `${totalControlCount()}`, label: t("statControls") },
    { value: `${totalCodeCount()}+`, label: t("statCodes") },
  ];

  const refs = [
    { href: "/troubleshooting", label: t("toolTroubleT"), body: t("toolTroubleB"), accent: "ice" },
    { href: "/fault-codes", label: t("toolCodesT"), body: t("toolCodesB"), accent: "ocean" },
    { href: "/safety", label: t("toolSafetyT"), body: t("toolSafetyB"), accent: "signal" },
  ] as const;

  return (
    <main id="top">
      <header className="bg-abyss relative overflow-hidden">
        <div className="animate-sway absolute inset-0 opacity-[0.05] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-28 sm:pb-24 sm:pt-32">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--hair)] bg-[var(--ovr-1)] px-3 py-1 text-xs font-medium tracking-wide text-aqua backdrop-blur">
            <AnchorMark className="size-3.5" />
            {brand} · crew only
          </p>
          <h1 className="max-w-4xl font-[family-name:var(--font-display)] text-[2.5rem] leading-[1.05] tracking-[-0.01em] text-ink text-balance sm:text-6xl">
            {t("heroHook")}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft text-pretty">{t("heroSub")}</p>

          <HeroAsk />

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/tech" className="rounded-full bg-signal px-6 py-3 text-sm font-bold text-onaccent shadow-[var(--glow-aqua)] transition hover:brightness-105">
              {t("troubleshootBtn")}
            </Link>
            <Link href="/tech/training" className="glass rounded-full px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[var(--ovr-2)]">
              Training Rig
            </Link>
          </div>

          <dl className="mt-14 grid max-w-2xl grid-cols-3 gap-3 sm:mt-16">
            {stats.map((s) => (
              <div key={s.label} className="glass rounded-2xl px-5 py-5">
                <dt className="font-[family-name:var(--font-display)] text-2xl text-ink sm:text-3xl">{s.value}</dt>
                <dd className="mt-1 text-xs leading-tight text-muted">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <WaveDivider className="-mb-px" />
      </header>

      <section className="bg-tide border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3 text-sm text-ink-soft text-pretty">
            <span className="text-xl" aria-hidden>⚠️</span>
            <span>
              <span className="font-semibold text-ink">{t("safeStripTitle")}</span> {t("safeStripBody")}
            </span>
          </p>
          <Link href="/safety" className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-sm font-semibold text-ink transition hover:border-aqua">
            {t("safeStripCta")}
          </Link>
        </div>
      </section>

      <section className="bg-tide">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">On the job</p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">Tech portal</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_TOOLS.map((s) => (
              <Link key={s.href} href={s.href} className="glass group rounded-2xl p-5 transition hover:border-aqua">
                <h3 className="text-base font-bold text-ink">{s.label}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted text-pretty">{s.body}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-aqua">{t("toolOpen")} →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-tide border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">{t("toolsLabel")}</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">{t("toolsHeading")}</h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {refs.map((tool) => (
              <Link key={tool.href} href={tool.href} className={`accent-${tool.accent} glass group relative overflow-hidden rounded-3xl p-6 transition hover:border-[var(--c)]`}>
                <div className="flex size-11 items-center justify-center rounded-2xl bg-[var(--c-deep)] text-onaccent">
                  <AnchorMark className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-ink">{tool.label}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted text-pretty">{tool.body}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[var(--c)]">
                  {t("toolOpen")}
                  <svg viewBox="0 0 24 24" className="size-4" fill="none">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
