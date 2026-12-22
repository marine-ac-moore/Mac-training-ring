/** Browser-side helpers for the apprentice program: tech name, local drafts, shop-server submissions. */
import type { Submission } from "@/lib/apprentice-store";
import { track } from "@/lib/tech-identity";

export type { Submission };

export const KEY_TECH = "macm_tech_name";
const API = "/api/tech/apprentice";

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private window or full storage: the draft just lives in memory */
  }
}

export interface Draft {
  done: string[];
  answers: Record<string, string>;
}

export const draftKey = (month: number): string => `macm_apprentice_m${month}_draft`;
export const EMPTY_DRAFT: Draft = { done: [], answers: {} };

export async function loadSubmissions(): Promise<{ rows: Submission[]; fromServer: boolean }> {
  try {
    const res = await fetch(API, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { submissions?: Submission[] };
    return { rows: data.submissions ?? [], fromServer: true };
  } catch {
    return { rows: [], fromServer: false };
  }
}

export async function submit(body: Omit<Submission, "at">): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
    if (!res.ok || !data.success) return { ok: false, error: data.error ?? `HTTP ${res.status}` };
    track(`apprentice-${body.kind}`, body.kind === "test" ? `Month ${body.month}: ${body.score ?? 0} of ${body.total ?? 0}` : `Month ${body.month} worksheet turned in`);
    return { ok: true };
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not reach the shop server" };
  }
}

export const chip = (on: boolean): string =>
  `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${on ? "border-signal bg-signal text-onaccent" : "border-line bg-paper text-ink-soft hover:text-ink"}`;

export const fmtDate = (at: number): string => new Date(at).toLocaleDateString([], { month: "short", day: "numeric", year: "2-digit" });
