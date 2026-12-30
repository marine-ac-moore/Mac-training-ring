import type { Metadata } from "next";
import Link from "next/link";
import { Epa608Loader } from "@/components/tech/epa/Epa608Loader";

export const metadata: Metadata = {
  title: "MACM Tech — EPA 608 Core practice",
  robots: { index: false, follow: false },
};

const SHORTCUTS = [
  { href: "/tech/apprentice", label: "← Apprentice Program" },
  { href: "/tech/assistant", label: "Tech Assistant" },
  { href: "/tech/training", label: "Training Rig" },
] as const;

export default function Epa608Page(): React.ReactElement {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-8">
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">MACM crew only</p>
        <h1 className="mt-1 font-bold text-2xl text-ink">EPA 608 Core practice</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          The Core section everyone sits: ozone, the law, the three Rs, cylinders, safety, blends, oils, contamination and recovery. Sit the real Universal exam by the end of month 3.
        </p>
        <nav aria-label="Tech shortcuts" className="mt-4 flex flex-wrap gap-2">
          {SHORTCUTS.map((s) => (
            <Link key={s.href} href={s.href} className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
              {s.label}
            </Link>
          ))}
        </nav>
      </header>
      <Epa608Loader />
    </main>
  );
}
