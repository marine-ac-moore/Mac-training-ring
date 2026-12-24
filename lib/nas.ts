import { access, mkdir, readdir, writeFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { STANDARD_FOLDERS, type PhotoFolder } from "@/lib/photo-batch";

/**
 * Write-only NAS access for the tech portal.
 *
 * Techs never touch the NAS directly — the app (running on the Mac with the
 * share mounted) files things for them, and ONLY into the shapes Mr. Moore
 * approved: vessel folders containing "<unit> information -spec", "Evidence",
 * or a named job-photos folder. Nothing is ever overwritten or deleted.
 */

const MOUNT_CANDIDATES = ["/Volumes/MarineAC Team", "/Volumes/MarineAC Team-1"];
const VESSEL_ROOT = "1. Vessel";
const NAS_OP_TIMEOUT_MS = 10_000;

/**
 * Every NAS call goes through this guard: if macOS blocks the service's
 * network-volume access (TCC prompt waiting on the Mac's screen), fs calls
 * hang forever — this turns that into a clean, actionable error instead.
 */
export async function nasGuard<T>(op: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error(
            "NAS not responding — likely a macOS permission prompt waiting on the Mac (Allow network-volume access for node), or the share is unmounted",
          ),
        ),
      NAS_OP_TIMEOUT_MS,
    );
  });
  try {
    return await Promise.race([op, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** The share can mount as "MarineAC Team" or "MarineAC Team-1" (stale dirs). */
export async function shareRoot(): Promise<string> {
  for (const mount of MOUNT_CANDIDATES) {
    try {
      const root = join(mount, VESSEL_ROOT);
      await access(root);
      const entries = await readdir(root);
      if (entries.length > 0) return mount;
    } catch {
      // try next candidate
    }
  }
  throw new Error("NAS is not mounted");
}

export async function vesselRoot(): Promise<string> {
  return join(await shareRoot(), VESSEL_ROOT);
}

/** Human text → safe single folder/file segment (no traversal, no slashes). */
export function safeName(input: string): string {
  const cleaned = input
    .replace(/[/\\:*?"<>|]/g, " ")
    .replace(/\.\.+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) throw new Error("Empty name");
  return cleaned.slice(0, 80);
}

export async function listVessels(): Promise<string[]> {
  const root = await vesselRoot();
  const entries = await readdir(root, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));
}

function normVessel(s: string): string {
  return s
    .toLowerCase()
    .replace(/[#\d]*[✅✔✓]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function bigrams(s: string): Set<string> {
  const t = normVessel(s).replace(/ /g, "");
  const out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}

/** Dice coefficient on character bigrams — 0..1 similarity. */
function similarity(a: string, b: string): number {
  const A = bigrams(a);
  const B = bigrams(b);
  if (A.size === 0 || B.size === 0) return 0;
  let hits = 0;
  for (const g of A) if (B.has(g)) hits++;
  return (2 * hits) / (A.size + B.size);
}

export type VesselResolution =
  | { kind: "exact"; name: string }
  | { kind: "suggest"; suggestions: string[] }
  | { kind: "new" };

/**
 * Resolve a typed boat name against existing folders. NEVER creates.
 * exact = normalized match or one folder containing/contained-by the name;
 * suggest = close-but-not-certain candidates (typos, partial names);
 * new = nothing remotely similar.
 */
export async function resolveVessel(typed: string): Promise<VesselResolution> {
  const vessels = await listVessels();
  const want = normVessel(typed);
  if (!want) return { kind: "new" };

  const exact = vessels.find((v) => normVessel(v) === want);
  if (exact) return { kind: "exact", name: exact };

  // one unambiguous containment ("lucy" -> "143 lucy (halter marine )")
  const containing = vessels.filter((v) => {
    const n = normVessel(v);
    return n.includes(want) || want.includes(n);
  });
  if (containing.length === 1) return { kind: "exact", name: containing[0] };

  const scored = vessels
    .map((v) => ({ v, score: similarity(typed, v) }))
    .filter((x) => x.score >= 0.45)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.v);
  const suggestions = [...new Set([...containing.slice(0, 3), ...scored])].slice(0, 3);
  return suggestions.length ? { kind: "suggest", suggestions } : { kind: "new" };
}

/** Existing folder (case-insensitive) or — only when allowed — a new one. */
async function ensureVesselDir(vessel: string, allowCreate: boolean): Promise<string> {
  const root = await vesselRoot();
  const want = safeName(vessel);
  const existing = (await listVessels()).find(
    (v) => v.toLowerCase() === want.toLowerCase(),
  );
  if (existing) return join(root, existing);
  if (!allowCreate) {
    throw new Error(`Vessel folder "${want}" does not exist and creation was not confirmed`);
  }
  const dir = join(root, want);
  await mkdir(dir, { recursive: true });
  // A new boat gets the standard set so it looks like every other boat on the share.
  for (const sub of STANDARD_FOLDERS) await mkdir(join(dir, subfolderName(sub)), { recursive: true });
  return dir;
}

/** Same shape the browser sends per photo; defined once in photo-batch.ts. */
export type TechSubfolder = PhotoFolder;

function subfolderName(sub: TechSubfolder): string {
  switch (sub.kind) {
    case "evidence":
      return "Evidence";
    case "spec":
      return `${safeName(sub.unit)} information -spec`;
    case "job":
      return safeName(sub.name);
  }
}

/** Save uploaded files; never overwrite (unique suffix on collision). */
export async function savePhotos(
  vessel: string,
  sub: TechSubfolder,
  files: { name: string; data: Buffer }[],
  allowCreate = false,
): Promise<{ folder: string; saved: string[] }> {
  const vesselDir = await ensureVesselDir(vessel, allowCreate);
  const dir = join(vesselDir, subfolderName(sub));
  await mkdir(dir, { recursive: true });

  const saved: string[] = [];
  for (const f of files) {
    const name = await freeName(dir, safeName(f.name || "photo.jpg"));
    await writeFile(join(dir, name), f.data, { flag: "wx" });
    saved.push(name);
  }
  return { folder: dir, saved };
}

/** "Nameplate.jpg" already there → "Nameplate (2).jpg", "(3)" … — never overwrite, never a timestamp blob. */
async function freeName(dir: string, name: string): Promise<string> {
  if (!(await exists(join(dir, name)))) return name;
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  for (let n = 2; n < 1000; n++) {
    const candidate = `${stem} (${n})${ext}`;
    if (!(await exists(join(dir, candidate)))) return candidate;
  }
  return `${stem} ${Date.now()}${ext}`;
}

async function exists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}
