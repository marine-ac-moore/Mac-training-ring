import type { Metadata } from "next";
import { Explorer } from "@/components/Explorer";

export const metadata: Metadata = {
  title: "Troubleshooting | Marine A/C & Moore",
  description:
    "Plain-language marine A/C troubleshooting — find your symptom, see the likely causes, and know what's safe to check.",
};

export default function TroubleshootingPage() {
  return (
    <main className="bg-tide min-h-screen pt-20">
      <Explorer />
    </main>
  );
}
