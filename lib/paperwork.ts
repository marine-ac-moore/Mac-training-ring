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

function partLine(p: PartLine): string {
  const qty = p.qty?.trim() ? `${p.qty.trim()}x ` : "";
  const src = p.source?.trim() ? ` (source: ${p.source.trim()})` : "";
  const price = p.price?.trim()
    ? ` — $${p.price.trim().replace(/^\$/, "")}`
    : ` — (PRICE TBD — source: ${p.source?.trim() || "ASK"})`;
  return p.price?.trim()
    ? `- ${qty}${p.name.trim()}${price}${src}`
    : `- ${qty}${p.name.trim()}${price}`;
}

export function buildDescription(p: Paperwork): string {
  const jobTime = p.travelMinutes?.trim()
    ? `${p.jobHours.trim()} (travel: ${p.travelMinutes.trim()} min)`
    : p.jobHours.trim();

  const parts = p.parts.filter((x) => x.name.trim());

  return [
    "Customer notes to tech:",
    bullets(p.customerNotes, "- N/A"),
    "",
    `Job time: ${jobTime}`,
    "",
    "Job description:",
    bullets(p.jobDescription),
    "",
    "Parts:",
    parts.length ? parts.map(partLine).join("\n") : "- ",
    "",
    "Future work/estimates/recommendations:",
    bullets(p.futureWork),
  ].join("\n");
}

export function eventTitle(p: Paperwork): string {
  const base = p.vessel.trim();
  return p.readyToBill ? `${base} ✅` : base;
}
