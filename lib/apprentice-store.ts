/** Server-side store for apprentice worksheets and test results (data/apprentice.json, atomic writes). */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PROGRAM } from "./apprentice/program";
import { normalizeTech } from "./tech-name";

export type SubmissionKind = "worksheet" | "test";

export interface Submission {
  tech: string;
  month: number;
  kind: SubmissionKind;
  /** Written answers (worksheet) or chosen answers by question id (test) */
  answers: Record<string, string>;
  /** Task ids ticked off (worksheet) */
  done: string[];
  /** Test only */
  score?: number;
  total?: number;
  at: number;
}

interface StoreFile {
  submissions: Submission[];
}

const DATA_DIR = join(process.cwd(), "data");
const FILE = join(DATA_DIR, "apprentice.json");
const MAX = 5000;
const MAX_ANSWERS = 80;
const MAX_ANSWER_LEN = 4000;

export async function loadSubmissions(): Promise<StoreFile> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf-8")) as Partial<StoreFile>;
    const rows = Array.isArray(parsed.submissions) ? parsed.submissions : [];
    return { submissions: rows.map((r) => ({ ...r, tech: normalizeTech(r.tech) || r.tech })) };
  } catch {
    return { submissions: [] };
  }
}

async function save(store: StoreFile): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(store, null, 2));
  await rename(tmp, FILE);
}

const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim().length > 0 && v.length <= max ? v.trim() : null);

function parseAnswers(v: unknown): Record<string, string> | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const entries = Object.entries(v as Record<string, unknown>);
  if (entries.length > MAX_ANSWERS) return null;
  const out: Record<string, string> = {};
  for (const [k, val] of entries) {
    if (typeof val !== "string" || k.length > 40 || val.length > MAX_ANSWER_LEN) return null;
    out[k] = val;
  }
  return out;
}

/** Validate an untrusted body into a submission, or return the reason it was rejected. */
export function parseSubmission(body: unknown): { submission: Submission } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Bad request" };
  const b = body as Record<string, unknown>;
  const tech = normalizeTech(str(b.tech, 40));
  if (!tech) return { error: "Put your name in first" };
  const month = typeof b.month === "number" ? Math.round(b.month) : NaN;
  if (!PROGRAM.some((m) => m.n === month)) return { error: "Unknown month" };
  const kind: SubmissionKind | null = b.kind === "worksheet" || b.kind === "test" ? b.kind : null;
  if (!kind) return { error: "Unknown kind" };
  const answers = parseAnswers(b.answers ?? {});
  if (!answers) return { error: "Answers too long" };
  const done = Array.isArray(b.done) ? b.done.filter((d): d is string => typeof d === "string" && d.length <= 40).slice(0, MAX_ANSWERS) : [];
  const num = (v: unknown): number | undefined => (typeof v === "number" && v >= 0 && v <= 999 ? Math.round(v) : undefined);
  const submission: Submission = { tech, month, kind, answers, done, score: num(b.score), total: num(b.total), at: Date.now() };
  return { submission };
}

export async function appendSubmission(s: Submission): Promise<void> {
  const store = await loadSubmissions();
  await save({ submissions: [...store.submissions, s].slice(-MAX) });
}
