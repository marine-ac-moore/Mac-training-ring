"use client";

import Link from "next/link";
import Image from "next/image";
import { getMetaFor, totalSymptomCount } from "@/lib/knowledge";
import { NAV_LINKS } from "@/lib/nav";
import { useLang, useT } from "./LangProvider";

const NAV_KEY: Record<string, string> = {
  "/": "navHome",
  "/safety": "navSafety",
  "/troubleshooting": "navTroubleshooting",
  "/fault-codes": "navFaultCodes",
  "/assistant": "navAskAI",
};

export function Footer(): React.ReactElement {
  const t = useT();
  const { lang } = useLang();
  const meta = getMetaFor(lang);
  return (
    <footer className="bg-abyss border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Image src="/logo-mark.png" alt="" width={28} height={28} className="size-7" />
            <span className="font-[family-name:var(--font-brand)] uppercase tracking-wide text-ink">
              {meta.business.split("—")[0].trim()}
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted text-pretty">
            Internal tech portal. Factory procedures from the manual library on the NAS plus the shop&apos;s job history, {meta.region}.
          </p>
          <a
            href={meta.phoneHref}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105"
          >
            {t("callBtn")} {meta.phone}
          </a>
        </div>

        <nav aria-label="Footer" className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            {t("footExplore")}
          </p>
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm text-ink-soft transition hover:text-ink"
            >
              {t(NAV_KEY[l.href] ?? "") || l.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-4">
          <p className="text-xs leading-relaxed text-muted text-pretty">
            {meta.disclaimer}
          </p>
          <p className="mt-2 text-[11px] text-muted">
            {totalSymptomCount()} guides · {meta.generatedFrom} · build LIVE-38
            (prod)
          </p>
        </div>
      </div>
    </footer>
  );
}
