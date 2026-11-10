import type { Metadata } from "next";
import { AiChat } from "@/components/AiChat";
import { getMeta } from "@/lib/knowledge";

export const metadata: Metadata = {
  title: "Ask the Assistant | Marine A/C & Moore",
  description:
    "Describe what your marine A/C is doing and get an instant, safety-first answer from the Marine A/C & Moore assistant.",
};

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const meta = getMeta();
  const sp = await searchParams;
  const initialQuestion = typeof sp.q === "string" ? sp.q : undefined;

  return (
    <main className="bg-tide min-h-screen pt-20">
      <AiChat
        business={meta.business}
        phone={meta.phone}
        initialQuestion={initialQuestion}
      />
    </main>
  );
}
