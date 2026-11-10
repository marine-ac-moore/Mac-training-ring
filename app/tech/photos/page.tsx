import type { Metadata } from "next";
import Link from "next/link";
import { PhotoUpload } from "@/components/tech/PhotoUpload";

export const metadata: Metadata = {
  title: "MACM Tech — Boat Photos",
  robots: { index: false, follow: false },
};

export default function PhotosPage(): React.ReactElement {
  return (
    <main className="mx-auto max-w-xl px-4 pb-24 pt-8">
      <header className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">
          MACM crew only
        </p>
        <h1 className="mt-1 font-bold text-2xl text-ink">Boat Photos</h1>
        <p className="mt-1 text-sm text-muted">
          Snap and file photos or videos straight to the boat&apos;s folder — no
          paperwork needed. Surveys, spec shots, evidence, before/after.
        </p>
        <nav aria-label="Tech shortcuts" className="mt-4 flex flex-wrap gap-2">
          <Link href="/tech"
            className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
            ← Paperwork
          </Link>
          <Link href="/tech/inventory"
            className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
            Truck Inventory
          </Link>
        </nav>
      </header>
      <PhotoUpload />
    </main>
  );
}
