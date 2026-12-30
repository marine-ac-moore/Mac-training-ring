import type { Metadata } from "next";
import Link from "next/link";
import { ApprenticeLoader } from "@/components/tech/apprentice/ApprenticeLoader";

export const metadata: Metadata = {
  title: "MACM Tech — Apprentice Program",
  robots: { index: false, follow: false },
};

const SHORTCUTS = [
  { href: "/tech", label: "← Paperwork" },
  { href: "/tech/training", label: "Training Rig" },
  { href: "/tech/assistant", label: "Tech Assistant" },
  { href: "/tech/epa608", label: "EPA 608 Practice" },
] as const;

export default function ApprenticePage(): React.ReactElement {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-8">
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">MACM crew only</p>
        <h1 className="mt-1 font-bold text-2xl text-ink">Apprentice Program</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Twelve months from seawater basics to chiller refits. Two weekends of homework a month, a test at the end of each one.
        </p>
        <nav aria-label="Tech shortcuts" className="mt-4 flex flex-wrap gap-2">
          {SHORTCUTS.map((s) => (
            <Link key={s.href} href={s.href} className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
              {s.label}
            </Link>
          ))}
        </nav>
      </header>
      <ApprenticeLoader />
    </main>
  );
}
