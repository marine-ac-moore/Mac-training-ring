"use client";

import Link from "next/link";
import { WaveDivider } from "@/components/WaveDivider";
import { HeroAsk } from "@/components/HeroAsk";
import { AnchorMark } from "@/components/icons";
import { useT } from "@/components/LangProvider";
import { getMeta } from "@/lib/knowledge";
import { totalControlCount, totalCodeCount } from "@/lib/controls";

export default function Home() {
  const t = useT();
  const meta = getMeta();
  const brand = meta.business.split("—")[0].trim();

  const stats = [
    { value: meta.totalJobs.toLocaleString(), label: t("statJobs") },
    { value: `${totalControlCount()}`, label: t("statControls") },
    { value: `${totalCodeCount()}+`, label: t("statCodes") },
  ];

  const services = [
    { t: t("svc1T"), b: t("svc1B"), icon: "🌊" },
    { t: t("svc2T"), b: t("svc2B"), icon: "❄️" },
    { t: t("svc3T"), b: t("svc3B"), icon: "🧊" },
    { t: t("svc4T"), b: t("svc4B"), icon: "🛠️" },
    { t: t("svc5T"), b: t("svc5B"), icon: "✅" },
    { t: t("svc6T"), b: t("svc6B"), icon: "📅" },
  ];

  const tools = [
    { href: "/troubleshooting", label: t("toolTroubleT"), body: t("toolTroubleB"), accent: "ice" },
    { href: "/fault-codes", label: t("toolCodesT"), body: t("toolCodesB"), accent: "ocean" },
    { href: "/safety", label: t("toolSafetyT"), body: t("toolSafetyB"), accent: "signal" },
  ] as const;

  return (
    <main id="top">
      {/* ---------------- Hero ---------------- */}
      <header className="bg-abyss relative overflow-hidden">
        <div className="animate-sway absolute inset-0 opacity-[0.05] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-24 pt-28 sm:pb-32 sm:pt-32">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--hair)] bg-[var(--ovr-1)] px-3 py-1 text-xs font-medium tracking-wide text-aqua backdrop-blur">
            <AnchorMark className="size-3.5" />
            {brand}
          </p>
          <h1 className="max-w-4xl font-[family-name:var(--font-display)] text-[2.5rem] leading-[1.05] tracking-[-0.01em] text-ink text-balance sm:text-6xl">
            {t("heroHook")}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft text-pretty">
            {t("heroSub")}
          </p>

          {/* AI ask bar — the main draw, right up top */}
          <HeroAsk />

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={meta.phoneHref}
              className="rounded-full bg-signal px-6 py-3 text-sm font-bold text-onaccent shadow-[var(--glow-aqua)] transition hover:brightness-105"
            >
              {t("callBtn")} {meta.phone}
            </a>
            <Link
              href="/troubleshooting"
              className="glass rounded-full px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[var(--ovr-2)]"
            >
              {t("troubleshootBtn")}
            </Link>
          </div>

          {/* Stats band */}
          <dl className="mt-16 grid max-w-2xl grid-cols-3 gap-3 sm:mt-20">
            {stats.map((s) => (
              <div key={s.label} className="glass rounded-2xl px-5 py-5">
                <dt className="font-[family-name:var(--font-display)] text-2xl text-ink sm:text-3xl">
                  {s.value}
                </dt>
                <dd className="mt-1 text-xs leading-tight text-muted">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <WaveDivider className="-mb-px" />
      </header>

      {/* ---------------- Safety strip ---------------- */}
      <section className="bg-tide border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3 text-sm text-ink-soft text-pretty">
            <span className="text-xl" aria-hidden>
              ⚠️
            </span>
            <span>
              <span className="font-semibold text-ink">
                {t("safeStripTitle")}
              </span>{" "}
              {t("safeStripBody")}
            </span>
          </p>
          <Link
            href="/safety"
            className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-sm font-semibold text-ink transition hover:border-aqua"
          >
            {t("safeStripCta")}
          </Link>
        </div>
      </section>

      {/* ---------------- Who we are ---------------- */}
      <section className="bg-tide">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">
              {t("whoLabel")}
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">
              {t("whoHeading")}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft text-pretty">
              {t("whoBody")}
            </p>
          </div>

          {/* Services grid */}
          <div className="mt-12">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">
              {t("doLabel")}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <div key={s.t} className="glass rounded-2xl p-5">
                  <span className="text-2xl" aria-hidden>
                    {s.icon}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-ink">{s.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted text-pretty">
                    {s.b}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Warranty ---------------- */}
      <section className="bg-tide border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="glass grid gap-6 rounded-3xl p-7 sm:grid-cols-[auto_1fr] sm:items-center sm:p-10">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-aqua/15 text-3xl">
              🛡️
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">
                {t("warrLabel")}
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl leading-tight text-ink text-balance sm:text-3xl">
                {t("warrHeading")}
              </h2>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft text-pretty">
                {t("warrBody")}
              </p>
              <a
                href={meta.phoneHref}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105"
              >
                {t("warrCta")} — {meta.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Tools CTA ---------------- */}
      <section className="bg-tide">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">
              {t("toolsLabel")}
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">
              {t("toolsHeading")}
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {tools.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className={`accent-${tool.accent} glass group relative overflow-hidden rounded-3xl p-6 transition hover:border-[var(--c)]`}
              >
                <div className="flex size-11 items-center justify-center rounded-2xl bg-[var(--c-deep)] text-onaccent">
                  <AnchorMark className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-ink">{tool.label}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted text-pretty">
                  {tool.body}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[var(--c)]">
                  {t("toolOpen")}
                  <svg viewBox="0 0 24 24" className="size-4" fill="none">
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Personalization teaser ---------------- */}
      <section className="bg-tide px-5 pb-20">
        <div className="mx-auto max-w-5xl">
          <div className="glass-strong relative overflow-hidden rounded-3xl px-7 py-12 sm:px-12 sm:py-14">
            <div className="absolute -right-10 -top-10 size-56 rounded-full bg-aqua/20 blur-3xl" />
            <div className="relative max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-aqua">
                {t("teaseLabel")}
              </p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">
                {t("teaseHeading")}
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-soft text-pretty">
                {t("teaseBody")}
              </p>
              <a
                href={meta.phoneHref}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105"
              >
                {t("teaseCta")} — {meta.phone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
