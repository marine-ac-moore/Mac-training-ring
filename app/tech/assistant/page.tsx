import type { Metadata } from "next";
import Link from "next/link";
import { AiChat } from "@/components/AiChat";
import { getMeta } from "@/lib/knowledge";

export const metadata: Metadata = {
  title: "MACM Tech — Assistant",
  robots: { index: false, follow: false },
};

export default async function TechAssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }): Promise<React.ReactElement> {
  const meta = getMeta();
  const sp = await searchParams;
  const initialQuestion = typeof sp.q === "string" ? sp.q : undefined;
  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-8">
      <header className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">
          MACM crew only
        </p>
        <h1 className="mt-1 font-bold text-2xl text-ink">Tech Assistant</h1>
        <p className="mt-1 text-sm text-muted">
          Full-depth answers grounded in our manual library (294 docs) — fault
          codes, quick fixes, specs. It can also file your paperwork: describe
          the job, confirm the preview, done.
        </p>
        <nav aria-label="Tech shortcuts" className="mt-4 flex flex-wrap gap-2">
          <Link href="/tech"
            className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
            ← Paperwork form
          </Link>
          <Link href="/tech/inventory"
            className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink">
            Truck Inventory
          </Link>
        </nav>
      </header>
      <AiChat business={meta.business} phone={meta.phone} endpoint="/api/tech/chat" initialQuestion={initialQuestion} />
    </main>
  );
}
