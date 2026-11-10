import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Truck + shop inventory store — the par/on-hand model Mr. Moore designed:
 * each part has a target (par) and a live count (on-hand) per location.
 * Weekly restock = buy (par − on-hand) per truck. JSON on disk, atomic writes.
 */

export type Location = "edgar" | "brandon" | "shop";
export const LOCATIONS: Location[] = ["edgar", "brandon", "shop"];

export interface InventoryPart {
  id: string;
  name: string;
  aliases: string[];
  unit: string; // ea, lbs, ft, gal…
  par: Record<Location, number>;
  onHand: Record<Location, number>;
}

export interface AdjustLogEntry {
  ts: string;
  partId: string;
  location: Location;
  delta: number;
  by: string;
  note?: string;
}

interface InventoryFile {
  parts: InventoryPart[];
  log: AdjustLogEntry[];
}

const DATA_DIR = join(process.cwd(), "data");
const FILE = join(DATA_DIR, "inventory.json");

export async function loadInventory(): Promise<InventoryFile> {
  try {
    return JSON.parse(await readFile(FILE, "utf-8")) as InventoryFile;
  } catch {
    return { parts: [], log: [] };
  }
}

async function saveInventory(inv: InventoryFile): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(inv, null, 2));
  await rename(tmp, FILE);
}

/** Apply one adjustment (delta) or absolute set (set) to a part/location. */
export async function adjust(opts: {
  partId: string;
  location: Location;
  delta?: number;
  set?: number;
  setPar?: number;
  by: string;
  note?: string;
}): Promise<InventoryPart> {
  const inv = await loadInventory();
  const part = inv.parts.find((p) => p.id === opts.partId);
  if (!part) throw new Error(`Unknown part: ${opts.partId}`);

  if (typeof opts.setPar === "number") {
    part.par[opts.location] = Math.max(0, opts.setPar);
  }
  let delta = 0;
  if (typeof opts.set === "number") {
    delta = opts.set - part.onHand[opts.location];
  } else if (typeof opts.delta === "number") {
    delta = opts.delta;
  }
  if (delta !== 0) {
    part.onHand[opts.location] = Math.max(0, part.onHand[opts.location] + delta);
    inv.log.push({
      ts: new Date().toISOString(),
      partId: part.id,
      location: opts.location,
      delta,
      by: opts.by,
      note: opts.note,
    });
    if (inv.log.length > 5000) inv.log = inv.log.slice(-4000);
  }
  await saveInventory(inv);
  return part;
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Match a free-text part line from paperwork to an inventory part via its
 * aliases. Longest alias wins so "r-410a" beats "410".
 */
export async function matchPart(text: string): Promise<InventoryPart | null> {
  const inv = await loadInventory();
  const hay = ` ${norm(text)} `;
  let best: { part: InventoryPart; len: number } | null = null;
  for (const part of inv.parts) {
    for (const alias of part.aliases) {
      const a = norm(alias);
      if (a.length < 3) continue;
      if (hay.includes(` ${a} `) || hay.includes(`${a} `) || hay.includes(` ${a}`)) {
        if (!best || a.length > best.len) best = { part, len: a.length };
      }
    }
  }
  return best?.part ?? null;
}

/** Deduct paperwork parts from a tech's truck; returns what was deducted. */
export async function deductFromTruck(
  tech: string,
  parts: { name: string; qty?: string }[],
): Promise<{ name: string; qty: number; nowOnHand: number }[]> {
  if (tech !== "edgar" && tech !== "brandon") return [];
  const deducted: { name: string; qty: number; nowOnHand: number }[] = [];
  for (const p of parts) {
    if (!p.name?.trim()) continue;
    const match = await matchPart(p.name);
    if (!match) continue;
    const qty = Math.max(1, parseInt(p.qty ?? "1", 10) || 1);
    const updated = await adjust({
      partId: match.id,
      location: tech,
      delta: -qty,
      by: tech,
      note: `paperwork: ${p.name.trim().slice(0, 60)}`,
    });
    deducted.push({ name: match.name, qty, nowOnHand: updated.onHand[tech] });
  }
  return deducted;
}
