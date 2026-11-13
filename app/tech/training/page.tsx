import type { Metadata } from "next";
import Link from "next/link";
import { TrainingRigLoader } from "@/components/tech/training/TrainingRigLoader";

export const metadata: Metadata = {
  title: "MACM Tech — Training Rig",
  robots: { index: false, follow: false },
};

const SHORTCUTS = [
  { href: "/tech", label: "← Paperwork" },
  { href: "/tech/assistant", label: "Tech Assistant" },
  { href: "/fault-codes", label: "Fault Codes" },
  { href: "/tech/apprentice", label: "Apprentice Program" },
] as const;

export default function TrainingPage(): React.ReactElement {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-8">
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">MACM crew only</p>
        <h1 className="mt-1 font-bold text-2xl text-ink">Training Rig</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Pick the unit you&apos;re working on, see how it&apos;s built, then put your hands on it: gauges, meter, faults
          and lockouts behave like the real one. Mystery-fault scores are saved per tech.
        </p>
        <nav aria-label="Tech shortcuts" className="mt-4 flex flex-wrap gap-2">
          {SHORTCUTS.map((s) => (
            <Link key={s.href} href={s.href} className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
              {s.label}
            </Link>
          ))}
        </nav>
      </header>
      <TrainingRigLoader />
    </main>
  );
}
