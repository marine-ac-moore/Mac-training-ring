/**
 * Builds the calendar-event description in Marine A/C & Moore's exact 5-section
 * template — the same shape the daily template enforcer checks for and the
 * invoicing pipeline parses. Do not change section headers.
 */

export interface PartLine {
  name: string;
  qty?: string;
  price?: string;
  source?: string;
}

export interface Paperwork {
  vessel: string;
  tech: "edgar" | "brandon" | "other";
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  customerNotes: string;
  jobHours: string;
  travelMinutes?: string;
  jobDescription: string; // free text; lines become bullets
  parts: PartLine[];
  futureWork: string;
  readyToBill: boolean;
}

export const TECH_COLOR: Record<string, string | undefined> = {
  edgar: "6", // Tangerine
  brandon: "5", // Banana
  other: undefined,
};

function bullets(text: string, empty = "- "): string {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => (l.startsWith("-") ? l : `- ${l}`));
  return lines.length ? lines.join("\n") : empty;
}

/** "$12.50", "12.5", "12,50" → 12.5; anything else → null (price to be determined). */
export function parseMoney(v: string | undefined): number | null {
  if (!v) return null;
  const n = Number(v.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Quantity defaults to 1 when blank; "8", "8x", "8 ea" all read as 8. */
export function parseQty(v: string | undefined): number {
  const n = Number((v ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export const money = (n: number): string => `$${n.toFixed(2)}`;

export interface PartsTotal {
  total: number;
  /** Lines with no price: the total is incomplete until they are priced. */
  tbd: number;
}

/** The math the office used to do by hand: quantity times unit price, summed. */
export function partsTotal(parts: PartLine[]): PartsTotal {
  return parts
    .filter((p) => p.name.trim())
    .reduce<PartsTotal>(
      (acc, p) => {
        const price = parseMoney(p.price);
        return price === null ? { ...acc, tbd: acc.tbd + 1 } : { ...acc, total: acc.total + price * parseQty(p.qty) };
      },
      { total: 0, tbd: 0 },
    );
}

function partLine(p: PartLine): string {
  const qty = parseQty(p.qty);
  const price = parseMoney(p.price);
  const src = p.source?.trim() ? ` (source: ${p.source.trim()})` : "";
  const name = `${qty}x ${p.name.trim()}`;
  if (price === null) return `- ${name} — (PRICE TBD — source: ${p.source?.trim() || "ASK"})`;
  return qty === 1 ? `- ${name} — ${money(price)}${src}` : `- ${name} — ${money(price)} each = ${money(price * qty)}${src}`;
}

function partsSection(parts: PartLine[]): string {
  if (!parts.length) return "- ";
  const t = partsTotal(parts);
  const note = t.tbd ? ` (+ ${t.tbd} line${t.tbd === 1 ? "" : "s"} PRICE TBD)` : "";
  return [...parts.map(partLine), `Parts total: ${money(t.total)}${note}`].join("\n");
}

export function buildDescription(p: Paperwork, officeNotes: string[] = []): string {
  const travel = p.travelMinutes?.trim() ? `${p.travelMinutes.trim().replace(/[^0-9.]/g, "") || p.travelMinutes.trim()} min` : "none";
  const parts = p.parts.filter((x) => x.name.trim());
  const notes = [...officeNotes.map((l) => `- ${l}`), bullets(p.customerNotes, "")].filter(Boolean).join("\n") || "- N/A";

  return [
    "Customer notes to tech:",
    notes,
    "",
    `Job time: ${p.jobHours.trim()}`,
    `Travel time: ${travel}`,
    "",
    "Job description:",
    bullets(p.jobDescription),
    "",
    "Parts:",
    partsSection(parts),
    "",
    "Future work/estimates/recommendations:",
    bullets(p.futureWork),
  ].join("\n");
}

export function eventTitle(p: Paperwork): string {
  const base = p.vessel.trim();
  return p.readyToBill ? `${base} ✅` : base;
}

/** An existing event keeps its title; the only change allowed is adding the ready-to-bill mark. */
export function markTitle(existing: string, readyToBill: boolean): string {
  return readyToBill && !existing.includes("✅") ? `${existing.trim()} ✅` : existing;
}
