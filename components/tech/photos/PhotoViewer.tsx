"use client";

import { useEffect } from "react";
import { folderKey, folderLabel, MAX_LABEL_CHARS, type PhotoFolder } from "@/lib/photo-batch";
import { isVideo, type QueuedPhoto } from "./queue";

interface PhotoViewerProps {
  items: QueuedPhoto[];
  index: number;
  folders: PhotoFolder[];
  onIndex: (i: number) => void;
  onPatch: (id: string, patch: Partial<Pick<QueuedPhoto, "label" | "folder">>) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

const navBtn =
  "rounded-full border border-white/25 bg-white/10 px-3 py-2 text-sm font-semibold text-white disabled:opacity-30";

/** Full-screen look at one queued photo: confirm it is the right picture, label it, pick its folder. */
export function PhotoViewer({ items, index, folders, onIndex, onPatch, onRemove, onClose }: PhotoViewerProps): React.ReactElement | null {
  const photo = items[index];

  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
      else if (e.key === "ArrowRight" && index < items.length - 1) onIndex(index + 1);
    }
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, items.length, onClose, onIndex]);

  if (!photo) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Photo preview" className="fixed inset-0 z-[70] flex flex-col bg-black/95 text-white">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm text-white/70">
          {index + 1} of {items.length} · {photo.file.name}
        </span>
        <button type="button" onClick={onClose} className={navBtn} aria-label="Close preview">
          Close
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-2">
        {isVideo(photo) ? (
          <video src={photo.url} controls playsInline className="max-h-full max-w-full" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- local object URL, not an optimizable asset
          <img src={photo.url} alt={photo.label || photo.file.name} className="max-h-full max-w-full object-contain" />
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-white/15 bg-black/80 px-4 py-3">
        <input
          value={photo.label}
          maxLength={MAX_LABEL_CHARS}
          placeholder="Label this photo (becomes the file name)"
          onChange={(e) => onPatch(photo.id, { label: e.target.value })}
          className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2.5 text-[15px] text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/40"
        />
        <div className="flex items-center gap-2">
          <select
            aria-label="Folder for this photo"
            value={folderKey(photo.folder)}
            onChange={(e) => {
              const next = folders.find((f) => folderKey(f) === e.target.value);
              if (next) onPatch(photo.id, { folder: next });
            }}
            className="min-w-0 flex-1 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm text-white"
          >
            {folders.map((f) => (
              <option key={folderKey(f)} value={folderKey(f)} className="text-black">
                {folderLabel(f)}
              </option>
            ))}
          </select>
          <button type="button" className={navBtn} disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="Previous photo">
            ‹
          </button>
          <button type="button" className={navBtn} disabled={index >= items.length - 1} onClick={() => onIndex(index + 1)} aria-label="Next photo">
            ›
          </button>
          <button
            type="button"
            onClick={() => {
              onRemove(photo.id);
              if (items.length <= 1) onClose();
              else if (index >= items.length - 1) onIndex(index - 1);
            }}
            className="rounded-full border border-coral/60 px-3 py-2 text-sm font-semibold text-coral"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
