import type { Metadata } from "next";
import { ControlsSection } from "@/components/ControlsSection";

export const metadata: Metadata = {
  title: "Fault Codes | Marine A/C & Moore",
  description:
    "What the code on your marine A/C display means — across every control we service, with safe checks for each.",
};

export default function FaultCodesPage() {
  return (
    <main className="bg-tide min-h-screen pt-20">
      <ControlsSection />
    </main>
  );
}
