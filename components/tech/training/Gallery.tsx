"use client";

import { useState } from "react";
import type { Diagram } from "@/lib/training/controls";

interface GalleryProps {
  diagrams: Diagram[];
  title: string;
  /** Larger thumbnails for page spreads */
  wide?: boolean;
}

/** Thumbnail strip of rendered manual pages with a click-to-enlarge lightbox. */
export function Gallery({ diagrams, title, wide = false }: GalleryProps): React.ReactElement | null {
  const [open, setOpen] = useState<Diagram | null>(null);
  if (!diagrams.length) return null;
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted">{title}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {diagrams.map((d) => (
          <button key={d.src} type="button" onClick={() => setOpen(d)} className="shrink-0 overflow-hidden rounded-md border border-line bg-white" title={d.caption}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered manual page */}
            <img src={d.src} alt={d.caption} className={`${wide ? "h-36 w-52" : "h-24 w-32"} object-cover object-top`} loading="lazy" />
          </button>
        ))}
      </div>
      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3" onClick={() => setOpen(null)}>
          <div className="max-h-full max-w-6xl overflow-auto rounded-lg bg-white" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered manual page */}
            <img src={open.src} alt={open.caption} className="block max-w-full" />
            <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2 text-xs text-[#222]">
              <span>{open.caption}</span>
              <button type="button" className="rounded border border-[#999] px-2 py-0.5 font-semibold" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
