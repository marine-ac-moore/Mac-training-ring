"use client";

import dynamic from "next/dynamic";

/** Reads localStorage for name, month and drafts, so it only renders on the client. */
export const ApprenticeLoader = dynamic(() => import("./ApprenticeProgram").then((m) => m.ApprenticeProgram), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-sm text-muted">Loading the program…</p>,
});
