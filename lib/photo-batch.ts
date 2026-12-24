/**
 * Photo batch model shared by the browser (PhotoQueue) and the server
 * (paperwork + photos routes). A batch is N files plus one metadata entry per
 * file: the tech's label for the picture and the boat sub-folder it belongs in.
 * Pure functions only — no fs, no DOM — so both sides can import it.
 */

export type PhotoFolder =
  | { kind: "evidence" }
  | { kind: "spec"; unit: string }
  | { kind: "job"; name: string };

export interface PhotoMeta {
  label: string;
  folder: PhotoFolder;
}

export const EVIDENCE: PhotoFolder = { kind: "evidence" };

/**
 * Every boat folder starts with these (Mr. Moore, 2026-12-23), and every
 * folder dropdown offers them. "Units Location - Spec" is the spelling most
 * boats on the share already use. The NAS scaffold and the UI read this one list.
 */
export const STANDARD_FOLDERS: readonly PhotoFolder[] = [
  EVIDENCE,
  { kind: "job", name: "Units Location - Spec" },
  { kind: "job", name: "Boat photos" },
  { kind: "job", name: "Owners information - access instructions" },
];

export const MAX_LABEL_CHARS = 60;

/** Stable identity for a folder — same key means same destination on the NAS. */
export function folderKey(f: PhotoFolder): string {
  switch (f.kind) {
    case "evidence":
      return "evidence";
    case "spec":
      return `spec:${f.unit.trim().toLowerCase()}`;
    case "job":
      return `job:${f.name.trim().toLowerCase()}`;
  }
}

/** What the tech sees for a folder (mirrors the NAS folder naming). */
export function folderLabel(f: PhotoFolder): string {
  switch (f.kind) {
    case "evidence":
      return "Evidence";
    case "spec":
      return `${f.unit.trim() || "Unit"} information -spec`;
    case "job":
      return f.name.trim() || "Job photos";
  }
}

export function sameFolder(a: PhotoFolder, b: PhotoFolder): boolean {
  return folderKey(a) === folderKey(b);
}

function cleanFolder(raw: unknown): PhotoFolder {
  if (!raw || typeof raw !== "object") return EVIDENCE;
  const f = raw as { kind?: unknown; unit?: unknown; name?: unknown };
  if (f.kind === "spec") {
    const unit = typeof f.unit === "string" ? f.unit.trim() : "";
    return { kind: "spec", unit: unit || "unit" };
  }
  if (f.kind === "job") {
    const name = typeof f.name === "string" ? f.name.trim() : "";
    return { kind: "job", name: name || "Job photos" };
  }
  return EVIDENCE;
}

function cleanLabel(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_LABEL_CHARS);
}

/**
 * Parse the `photoMeta` form field. Always returns exactly `count` entries:
 * missing or malformed entries fall back to an unlabeled Evidence photo, so a
 * bad client can never make a file disappear or land outside the boat folder.
 */
export function parsePhotoMeta(raw: string | null | undefined, count: number): PhotoMeta[] {
  let list: unknown[] = [];
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }
  return Array.from({ length: count }, (_, i) => {
    const m = (list[i] ?? {}) as { label?: unknown; folder?: unknown };
    return { label: cleanLabel(m.label), folder: cleanFolder(m.folder) };
  });
}

function extensionOf(original: string, mime: string): string {
  const dot = original.lastIndexOf(".");
  if (dot > 0 && dot < original.length - 1 && original.length - dot <= 6) {
    return original.slice(dot).toLowerCase();
  }
  const byMime: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/heic": ".heic",
    "image/heif": ".heif",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
  };
  return byMime[mime] ?? ".jpg";
}

/**
 * File name on the NAS. A labeled photo is saved AS its label ("Compressor
 * nameplate.jpg") so the folder reads like a caption list; an unlabeled one
 * keeps the camera's name.
 */
export function fileNameFor(label: string, original: string, mime = ""): string {
  const ext = extensionOf(original, mime);
  const base = label.trim();
  if (!base) return original || `photo${ext}`;
  return `${base}${ext}`;
}

/**
 * Two photos labeled the same in one batch become "Label.jpg", "Label (2).jpg"
 * … so neither is lost or hidden behind a timestamp. Case-insensitive.
 */
export function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((n) => {
    const key = n.toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count === 1) return n;
    const dot = n.lastIndexOf(".");
    return dot > 0 ? `${n.slice(0, dot)} (${count})${n.slice(dot)}` : `${n} (${count})`;
  });
}

export interface FolderGroup<T> {
  folder: PhotoFolder;
  items: { item: T; name: string }[];
}

/**
 * Group a batch by destination folder and give every file its final name.
 * Order within a folder follows the order the tech added them.
 */
export function groupByFolder<T>(
  items: T[],
  metas: PhotoMeta[],
  originalName: (item: T) => string,
  mime: (item: T) => string = () => "",
): FolderGroup<T>[] {
  const groups = new Map<string, FolderGroup<T>>();
  items.forEach((item, i) => {
    const meta = metas[i] ?? { label: "", folder: EVIDENCE };
    const key = folderKey(meta.folder);
    const group = groups.get(key) ?? { folder: meta.folder, items: [] };
    group.items.push({ item, name: fileNameFor(meta.label, originalName(item), mime(item)) });
    groups.set(key, group);
  });
  return [...groups.values()].map((g) => {
    const names = uniqueNames(g.items.map((x) => x.name));
    return { folder: g.folder, items: g.items.map((x, i) => ({ item: x.item, name: names[i] })) };
  });
}

/** "3 to Evidence, 2 to Chiller information -spec" for the confirmation line. */
export function summarizeGroups(groups: { folder: PhotoFolder; count: number }[]): string {
  return groups.map((g) => `${g.count} to ${folderLabel(g.folder)}`).join(", ");
}
