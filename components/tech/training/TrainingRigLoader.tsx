"use client";

import dynamic from "next/dynamic";

/** The rig reads localStorage and drives the DOM directly, so it only renders on the client. */
export const TrainingRigLoader = dynamic(() => import("./TrainingRig").then((m) => m.TrainingRig), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-sm text-muted">Loading the rig…</p>,
});
