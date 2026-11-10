import type { Metadata } from "next";
import Link from "next/link";
import { InventoryList } from "@/components/tech/InventoryList";

export const metadata: Metadata = {
  title: "MACM Tech — Inventory",
  robots: { index: false, follow: false },
};

export default function InventoryPage(): React.ReactElement {
  return (
    <main className="mx-auto max-w-xl px-4 pb-24 pt-8">
      <header className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">
          MACM crew only
        </p>
        <h1 className="mt-1 font-bold text-2xl text-ink">Truck &amp; Shop Inventory</h1>
        <p className="mt-1 text-sm text-muted">
          Numbers are the Top-45 starting counts — hit − when you use something,
          + when you restock. Parts on your paperwork come off your truck
          automatically.
        </p>
        <nav aria-label="Tech shortcuts" className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/tech"
            className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink"
          >
            ← Paperwork
          </Link>
        </nav>
      </header>
      <InventoryList />
    </main>
  );
}
