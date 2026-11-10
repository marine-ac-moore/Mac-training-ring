import type { Metadata } from "next";
import { SafetySection } from "@/components/SafetySection";

export const metadata: Metadata = {
  title: "Safety | Marine A/C & Moore",
  description:
    "Read this first — the real hazards of marine air conditioning work and what you should never attempt yourself.",
};

export default function SafetyPage() {
  return (
    <main className="bg-tide min-h-screen pt-20">
      <SafetySection />
    </main>
  );
}
