"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { subscribeTech, track } from "@/lib/tech-identity";

/** Logs every page a signed-in tech opens. Renders nothing. */
export function ActivityTracker(): null {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) track("page", pathname);
    // The gate sets the name after this page already loaded: log that first page too.
    return subscribeTech(() => {
      if (pathname) track("page", pathname);
    });
  }, [pathname]);
  return null;
}
