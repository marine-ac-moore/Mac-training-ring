/** Server-side store for training-rig quiz results (data/training-log.json, atomic writes). */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeTech } from "./tech-name";

export const SIMS = ["Refrigeration", "Electrical", "Water side"] as const;
export type Sim = (typeof SIMS)[number];

export interface TrainingResult {
  tech: string;
  sim: Sim;
  unit: string;
  fault: string;
  ok: boolean;
  strikes: number;
  at: number;
}

interface LogFile {
  results: TrainingResult[];
}

const DATA_DIR = join(process.cwd(), "data");
const FILE = join(DATA_DIR, "training-log.json");
const MAX_RESULTS = 5000;

export async function loadTrainingLog(): Promise<LogFile> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf-8")) as Partial<LogFile>;
    const rows = Array.isArray(parsed.results) ? parsed.results : [];
    return { results: rows.map((r) => ({ ...r, tech: normalizeTech(r.tech) || r.tech })) };
  } catch {
    return { results: [] };
  }
}

async function save(log: LogFile): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(log, null, 2));
  await rename(tmp, FILE);
}

const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim().length > 0 && v.length <= max ? v.trim() : null);

/** Validate an untrusted body into a result, or return the reason it was rejected. */
export function parseResult(body: unknown): { result: TrainingResult } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Bad request" };
  const b = body as Record<string, unknown>;
  const tech = normalizeTech(str(b.tech, 40)) || "Unnamed";
  const sim = SIMS.find((s) => s === b.sim);
  if (!sim) return { error: "Unknown sim" };
  const unit = str(b.unit, 80);
  const fault = str(b.fault, 120);
  if (!unit || !fault) return { error: "Missing unit or fault" };
  if (typeof b.ok !== "boolean") return { error: "Missing result" };
  const strikes = typeof b.strikes === "number" && b.strikes >= 0 && b.strikes <= 99 ? Math.round(b.strikes) : 0;
  const at = typeof b.at === "number" && b.at > 0 ? b.at : Date.now();
  return { result: { tech, sim, unit, fault, ok: b.ok, strikes, at } };
}

export async function appendResult(result: TrainingResult): Promise<void> {
  const log = await loadTrainingLog();
  await save({ results: [...log.results, result].slice(-MAX_RESULTS) });
}
