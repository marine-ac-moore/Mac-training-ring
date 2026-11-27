import type { Metadata } from "next";
import { SafetySection } from "@/components/SafetySection";

export const metadata: Metadata = {
  title: "Shop rules | Marine A/C & Moore",
  description:
    "How MACM techs work on live equipment: factory procedures and the hard rules.",
};

export default function SafetyPage() {
  return (
    <main className="bg-tide min-h-screen pt-20">
      <SafetySection />
    </main>
  );
}
