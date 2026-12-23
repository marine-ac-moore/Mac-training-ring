import { EVIDENCE, type PhotoFolder, type PhotoMeta } from "@/lib/photo-batch";

/**
 * Browser-side photo queue: what the tech has picked so far, each with a
 * preview URL, a label and a destination folder. Pure helpers; the React
 * component lives in PhotoQueue.tsx.
 */

export interface QueuedPhoto {
  id: string;
  file: File;
  /** Object URL for the thumbnail / full-size preview. */
  url: string;
  label: string;
  folder: PhotoFolder;
}

let seq = 0;

function fileKey(f: File): string {
  return `${f.name}|${f.size}|${f.lastModified}`;
}

/**
 * Add newly picked files to the queue. The native picker replaces its own
 * selection every time, so we accumulate here — pick a group, pick another,
 * take one with the camera, and they all stay. Re-picking the same file is a
 * no-op rather than a duplicate.
 */
export function appendPhotos(prev: QueuedPhoto[], files: File[], folder: PhotoFolder = EVIDENCE): QueuedPhoto[] {
  const have = new Set(prev.map((p) => fileKey(p.file)));
  const added: QueuedPhoto[] = [];
  for (const file of files) {
    const key = fileKey(file);
    if (have.has(key)) continue;
    have.add(key);
    added.push({ id: `p${++seq}`, file, url: URL.createObjectURL(file), label: "", folder });
  }
  return added.length ? [...prev, ...added] : prev;
}

export function isVideo(p: QueuedPhoto): boolean {
  return p.file.type.startsWith("video/");
}

export function photoMetaOf(items: QueuedPhoto[]): PhotoMeta[] {
  return items.map((p) => ({ label: p.label, folder: p.folder }));
}

/** Files in queue order plus one metadata entry per file (same order). */
export function appendPhotosToForm(fd: FormData, items: QueuedPhoto[]): void {
  for (const p of items) fd.append("photos", p.file);
  fd.set("photoMeta", JSON.stringify(photoMetaOf(items)));
}

/** Free preview URLs for photos that left the queue (removed, or cleared after filing). */
export function revokeDropped(prev: QueuedPhoto[], next: QueuedPhoto[]): void {
  const keep = new Set(next.map((p) => p.id));
  for (const p of prev) if (!keep.has(p.id)) URL.revokeObjectURL(p.url);
}
