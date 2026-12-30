/** Service calls from the training rig, matched to a worksheet task. Pure helpers plus one fetch. */
import type { RigCalls } from "@/lib/apprentice/types";
import { normalizeTech } from "@/lib/tech-name";

export interface RigCall {
  tech: string;
  sim: string;
  unit: string;
  fault: string;
  ok: boolean;
  strikes: number;
  at: number;
}

const API = "/api/tech/training";

export async function loadRigCalls(): Promise<{ rows: RigCall[]; fromServer: boolean }> {
  try {
    const res = await fetch(API, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { results?: RigCall[] };
    return { rows: Array.isArray(data.results) ? data.results : [], fromServer: true };
  } catch {
    return { rows: [], fromServer: false };
  }
}

/** The latest `need.n` calls this tech worked on the task's sim, oldest first. */
export function callsForTask(rows: RigCall[], tech: string, need: RigCalls): RigCall[] {
  const who = normalizeTech(tech);
  if (!who) return [];
  return rows
    .filter((r) => normalizeTech(r.tech) === who && r.sim === need.sim)
    .sort((a, b) => a.at - b.at)
    .slice(-need.n);
}

export const fmtCallDate = (at: number): string => new Date(at).toLocaleDateString([], { month: "short", day: "numeric" });

/** One line per call, the text that is turned in with the worksheet and shown on the Progress tab. */
export function callsSummary(calls: RigCall[]): string {
  return calls
    .map((c, i) => `${i + 1}. ${c.unit} · ${c.fault} · ${c.ok ? "correct" : "missed"}${c.strikes ? ` · ${c.strikes} strike${c.strikes === 1 ? "" : "s"}` : ""} · ${fmtCallDate(c.at)}`)
    .join("\n");
}
