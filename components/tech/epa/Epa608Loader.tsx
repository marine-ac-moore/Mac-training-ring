"use client";

import dynamic from "next/dynamic";

/** The paper is drawn from a random seed in the browser, so it renders client-side only. */
export const Epa608Loader = dynamic(() => import("./Epa608Practice").then((m) => m.Epa608Practice), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-sm text-muted">Drawing your paper…</p>,
});
