/** Quiz result logging: shop server first, this browser as a fallback. */
import { normalizeTech } from "../tech-name";
import { esc, store, type Q } from "./rig-ui";

export interface LogEntry {
  tech: string;
  sim: "Refrigeration" | "Electrical" | "Water side";
  unit: string;
  fault: string;
  ok: boolean;
  strikes: number;
  at: number;
}

export interface SectionCtx {
  $: Q;
  techName: () => string;
  unitLabel: () => string;
  log: (sim: LogEntry["sim"], fault: string, ok: boolean, strikes: number) => void;
}

const LOCAL_KEY = "macm-training-log-v2";
const API = "/api/tech/training";

export async function saveResult(entry: LogEntry): Promise<void> {
  const local = store.get<LogEntry[]>(LOCAL_KEY, []);
  store.set(LOCAL_KEY, [...local, entry].slice(-500));
  try {
    const res = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(entry) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch {
    /* offline: the local copy keeps the Progress tab honest on this device */
  }
}

async function loadResults(): Promise<{ rows: LogEntry[]; fromServer: boolean }> {
  try {
    const res = await fetch(API, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { results?: LogEntry[] };
    return { rows: data.results ?? [], fromServer: true };
  } catch {
    return { rows: store.get<LogEntry[]>(LOCAL_KEY, []), fromServer: false };
  }
}

interface TechTotals { n: number; ok: number; rn: number; rok: number; en: number; eok: number; wn: number; wok: number; st: number; last: number }

function totals(log: LogEntry[]): [string, TechTotals][] {
  const by = new Map<string, TechTotals>();
  for (const r of log) {
    const tech = normalizeTech(r.tech) || r.tech;
    const t = by.get(tech) ?? { n: 0, ok: 0, rn: 0, rok: 0, en: 0, eok: 0, wn: 0, wok: 0, st: 0, last: 0 };
    t.n++;
    t.ok += r.ok ? 1 : 0;
    if (r.sim === "Refrigeration") { t.rn++; t.rok += r.ok ? 1 : 0; }
    else if (r.sim === "Electrical") { t.en++; t.eok += r.ok ? 1 : 0; }
    else { t.wn++; t.wok += r.ok ? 1 : 0; }
    t.st += r.strikes || 0;
    t.last = Math.max(t.last, r.at);
    by.set(tech, t);
  }
  return [...by.entries()].sort((a, b) => b[1].last - a[1].last);
}

const pct = (a: number, b: number): string => (b ? `${Math.round((a / b) * 100)}%` : "—");

export async function renderProgress($: Q): Promise<void> {
  const { rows, fromServer } = await loadResults();
  $("#progSub").textContent = fromServer
    ? "Service-call results for every tech, saved on the shop server."
    : "Server not reachable — showing results stored in this browser only.";
  const techs = totals(rows);
  $("#techTbl").innerHTML = techs.length
    ? `<thead><tr><th>Tech</th><th>Calls</th><th>Score</th><th>Refrig.</th><th>Electrical</th><th>Water</th><th>Safety strikes</th><th>Last trained</th></tr></thead><tbody>${techs
        .map(([n, t]) => `<tr><td>${esc(n)}</td><td class="num">${t.n}</td><td class="num">${pct(t.ok, t.n)}</td><td class="num">${t.rok}/${t.rn}</td><td class="num">${t.eok}/${t.en}</td><td class="num">${t.wok}/${t.wn}</td><td class="num">${t.st}</td><td>${new Date(t.last).toLocaleDateString()}</td></tr>`)
        .join("")}</tbody>`
    : `<tbody><tr><td class="empty">No results yet. Put your name in at the top, then work a Service call on any tab.</td></tr></tbody>`;
  const rec = rows.slice(-25).reverse();
  $("#logTbl").innerHTML = rec.length
    ? `<thead><tr><th>When</th><th>Tech</th><th>Unit</th><th>Sim</th><th>Fault</th><th>Result</th><th>Strikes</th></tr></thead><tbody>${rec
        .map((r) => `<tr><td>${new Date(r.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td>${esc(r.tech)}</td><td>${esc(r.unit ?? "")}</td><td>${r.sim}</td><td>${esc(r.fault)}</td><td style="color:var(${r.ok ? "--ok" : "--crit"})">${r.ok ? "Correct" : "Missed"}</td><td class="num">${r.strikes || 0}</td></tr>`)
        .join("")}</tbody>`
    : `<tbody><tr><td class="empty">Calls show up here as techs answer them.</td></tr></tbody>`;
}
