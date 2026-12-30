"use client";

import dynamic from "next/dynamic";

/** Papers are drawn from a random seed in the browser and the tab comes from the URL, so this renders client-side only. */
export const Epa608Loader = dynamic(() => import("./Epa608Hub").then((m) => m.Epa608Hub), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-sm text-muted">Loading…</p>,
});
