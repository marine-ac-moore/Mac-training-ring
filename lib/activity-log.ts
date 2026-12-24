/** Server-side usage log (data/activity.json): who was in the portal, when, and what they did. Admin-only to read. */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeTech } from "./tech-name";

export interface ActivityEvent {
  tech: string;
  /** Short event name: page, gate-accept, rig-unit, service-call, apprentice-worksheet, apprentice-test, assistant */
  event: string;
  path: string;
  detail: string;
  at: number;
}

interface LogFile {
  events: ActivityEvent[];
}

const DATA_DIR = join(process.cwd(), "data");
const FILE = join(DATA_DIR, "activity.json");
const MAX_EVENTS = 20000;

export async function loadActivity(): Promise<LogFile> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf-8")) as Partial<LogFile>;
    return { events: Array.isArray(parsed.events) ? parsed.events : [] };
  } catch {
    return { events: [] };
  }
}

async function save(log: LogFile): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(log));
  await rename(tmp, FILE);
}

/**
 * Writes run one after another. A page view and a sign-in arrive together;
 * two concurrent read-modify-write cycles would lose one event and race on
 * the same temp file (ENOENT on rename, seen 2026-12-23).
 */
let queue: Promise<void> = Promise.resolve();
function serialized(op: () => Promise<void>): Promise<void> {
  const next = queue.then(op, op);
  queue = next.catch(() => undefined);
  return next;
}

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function parseEvent(body: unknown): { event: ActivityEvent } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Bad request" };
  const b = body as Record<string, unknown>;
  const tech = normalizeTech(str(b.tech, 40));
  if (!tech) return { error: "No tech name" };
  const event = str(b.event, 40);
  if (!/^[a-z][a-z0-9-]*$/.test(event)) return { error: "Bad event" };
  const path = str(b.path, 120) || "/";
  const detail = str(b.detail, 200);
  const at = typeof b.at === "number" && b.at > 0 && b.at < Date.now() + 60_000 ? b.at : Date.now();
  return { event: { tech, event, path, detail, at } };
}

export function appendEvent(e: ActivityEvent): Promise<void> {
  return serialized(async () => {
    const log = await loadActivity();
    await save({ events: [...log.events, e].slice(-MAX_EVENTS) });
  });
}

/** True when the request carries the admin PIN from the environment. Never compare against a hardcoded value. */
export function isAdmin(req: Request): "ok" | "unset" | "no" {
  const pin = process.env.MACM_ADMIN_PIN?.trim();
  if (!pin) return "unset";
  return (req.headers.get("x-admin-pin") ?? "").trim() === pin ? "ok" : "no";
}
