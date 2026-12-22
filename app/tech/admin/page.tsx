import type { Metadata } from "next";
import { ActivityAdmin } from "@/components/tech/admin/ActivityAdmin";

export const metadata: Metadata = {
  title: "Portal usage | MACM",
  robots: { index: false, follow: false },
};

/** Not linked from the menu. Who was in the portal, when, and what they did. PIN from the server environment. */
export default function AdminPage(): React.ReactElement {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-[11px] font-bold uppercase tracking-widest text-aqua">Shop only</p>
      <h1 className="mt-1 text-3xl font-bold text-ink">Portal usage</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">Every tech signs in by name at the shop-rules screen. From then on each page, rig unit, service call, worksheet, test and assistant question is logged under that name. Techs cannot see this page.</p>
      <div className="mt-6">
        <ActivityAdmin />
      </div>
    </main>
  );
}
