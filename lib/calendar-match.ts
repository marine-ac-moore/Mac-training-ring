/** Pure helpers: find the calendar event a day's paperwork belongs to, without touching the calendar. */

export interface DayEvent {
  id: string;
  summary: string;
  description: string;
  start: string;
  end: string;
  colorId?: string;
}

export type MatchKind = "exact" | "close" | "other";

export interface MatchedEvent extends DayEvent {
  match: MatchKind;
  /** The description already holds a filed paperwork template. */
  alreadyFiled: boolean;
}

/** Strip the status marks the office puts in titles (✅, #1234, [NEEDS_TEMPLATE]) and punctuation. */
export function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .replace(/\[needs_template\]/g, " ")
    .replace(/#\d+/g, " ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let left = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = Math.min(prev[j] + 1, left + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev[j - 1] = left;
      left = cur;
    }
    prev[b.length] = left;
  }
  return prev[b.length];
}

/** 0..1, where 1 is the same name. Token overlap plus edit distance, so "Sea Breeze" matches "Seabreeze" and "Sea Breeze II". */
export function similarity(a: string, b: string): number {
  const x = normalizeTitle(a), y = normalizeTitle(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const ta = new Set(x.split(" ")), tb = new Set(y.split(" "));
  const overlap = [...ta].filter((t) => tb.has(t)).length / Math.max(ta.size, tb.size);
  const compact = (s: string): string => s.replace(/ /g, "");
  const ca = compact(x), cb = compact(y);
  const edit = 1 - levenshtein(ca, cb) / Math.max(ca.length, cb.length);
  const contains = ca.includes(cb) || cb.includes(ca) ? 0.85 : 0;
  return Math.max(overlap, edit, contains);
}

export const CLOSE_THRESHOLD = 0.6;

export function isFiledTemplate(description: string): boolean {
  return /customer notes to tech:/i.test(description) && /job description:/i.test(description);
}

export function matchEvents(vessel: string, events: DayEvent[]): MatchedEvent[] {
  return events.map((e) => {
    // Exact means the same words once the office's marks are stripped; any spelling difference is a discrepancy the tech confirms.
    const exact = normalizeTitle(vessel) === normalizeTitle(e.summary);
    const match: MatchKind = exact ? "exact" : similarity(vessel, e.summary) >= CLOSE_THRESHOLD ? "close" : "other";
    return { ...e, match, alreadyFiled: isFiledTemplate(e.description) };
  });
}

/**
 * What to do with today's events for this boat:
 * - attach: exactly one event carries this boat's name and nothing else is close, and no paperwork is on it yet
 * - create: nothing on the day is even close
 * - ask: anything else (a near-miss name, two candidates, or paperwork already filed on the match)
 */
export function decide(matches: MatchedEvent[]): { action: "attach"; event: MatchedEvent } | { action: "create" } | { action: "ask" } {
  const exact = matches.filter((m) => m.match === "exact");
  const close = matches.filter((m) => m.match === "close");
  if (exact.length === 1 && close.length === 0 && !exact[0].alreadyFiled) return { action: "attach", event: exact[0] };
  if (exact.length === 0 && close.length === 0) return { action: "create" };
  return { action: "ask" };
}

/** Keep the office's scheduling note: it becomes the first customer-notes bullet(s). Templates are never merged. */
export function officeNotes(description: string): string[] {
  if (!description.trim() || isFiledTemplate(description)) return [];
  return description
    .replace(/\[NEEDS_TEMPLATE\]/gi, "")
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .map((l) => `Office: ${l}`);
}
