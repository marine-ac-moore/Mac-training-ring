import type { Metadata } from "next";
import Link from "next/link";
import { PaperworkForm } from "@/components/tech/PaperworkForm";

export const metadata: Metadata = {
  title: "MACM Tech — Paperwork",
  robots: { index: false, follow: false },
};

const TECH_SHORTCUTS = [
  { href: "/tech/inventory", label: "Truck Inventory" },
  { href: "/tech/photos", label: "Boat Photos" },
  { href: "/troubleshooting", label: "Troubleshooting" },
  { href: "/fault-codes", label: "Fault Codes" },
  { href: "/tech/assistant", label: "Tech Assistant" },
  { href: "/tech/training", label: "Training Rig" },
  { href: "/tech/apprentice", label: "Apprentice Program" },
  { href: "/tech/epa608", label: "EPA 608 Practice" },
] as const;

export default function TechPage(): React.ReactElement {
  return (
    <main className="mx-auto max-w-xl px-4 pb-24 pt-8">
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">
          MACM crew only
        </p>
        <h1 className="mt-1 font-bold text-2xl text-ink">Job Paperwork</h1>
        <p className="mt-1 text-sm text-muted">
          Fill it in like you&apos;d write it on the calendar — every line matters:
          your write-up becomes the customer&apos;s invoice.
        </p>
        <nav aria-label="Tech shortcuts" className="mt-4 flex flex-wrap gap-2">
          {TECH_SHORTCUTS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink"
            >
              {s.label} →
            </Link>
          ))}
        </nav>
      </header>
      <PaperworkForm />
      <p className="mt-8 text-center text-[11px] text-muted">
        Inventory &amp; manual lookup — coming next · tech portal v1
      </p>
    </main>
  );
}
