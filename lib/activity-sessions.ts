/** Pure helpers for the admin usage view: group a tech's events into visits and summarize per tech. */
import type { ActivityEvent } from "./activity-log";

export const VISIT_GAP_MS = 30 * 60 * 1000;

export interface Visit {
  tech: string;
  start: number;
  end: number;
  events: ActivityEvent[];
}

export interface TechSummary {
  tech: string;
  visits: number;
  minutes: number;
  lastSeen: number;
  pages: number;
  serviceCalls: number;
  serviceCorrect: number;
  worksheets: number;
  tests: number;
  assistant: number;
}

/** Split events into visits: same tech, gaps under 30 minutes. Newest visit first. */
export function toVisits(events: ActivityEvent[]): Visit[] {
  const sorted = [...events].sort((a, b) => a.tech.localeCompare(b.tech) || a.at - b.at);
  const visits: Visit[] = [];
  for (const e of sorted) {
    const last = visits[visits.length - 1];
    if (last && last.tech === e.tech && e.at - last.end <= VISIT_GAP_MS) {
      visits[visits.length - 1] = { ...last, end: e.at, events: [...last.events, e] };
    } else {
      visits.push({ tech: e.tech, start: e.at, end: e.at, events: [e] });
    }
  }
  return visits.sort((a, b) => b.start - a.start);
}

export function summarize(events: ActivityEvent[]): TechSummary[] {
  const by = new Map<string, TechSummary>();
  for (const v of toVisits(events)) {
    const s = by.get(v.tech) ?? { tech: v.tech, visits: 0, minutes: 0, lastSeen: 0, pages: 0, serviceCalls: 0, serviceCorrect: 0, worksheets: 0, tests: 0, assistant: 0 };
    const counts = v.events.reduce(
      (acc, e) => ({
        pages: acc.pages + (e.event === "page" ? 1 : 0),
        serviceCalls: acc.serviceCalls + (e.event === "service-call" ? 1 : 0),
        serviceCorrect: acc.serviceCorrect + (e.event === "service-call" && e.detail.includes("· correct") ? 1 : 0),
        worksheets: acc.worksheets + (e.event === "apprentice-worksheet" ? 1 : 0),
        tests: acc.tests + (e.event === "apprentice-test" ? 1 : 0),
        assistant: acc.assistant + (e.event === "assistant" ? 1 : 0),
      }),
      { pages: 0, serviceCalls: 0, serviceCorrect: 0, worksheets: 0, tests: 0, assistant: 0 },
    );
    by.set(v.tech, {
      ...s,
      visits: s.visits + 1,
      // A one-event visit still counts as a minute in the door.
      minutes: s.minutes + Math.max(1, Math.round((v.end - v.start) / 60000)),
      lastSeen: Math.max(s.lastSeen, v.end),
      pages: s.pages + counts.pages,
      serviceCalls: s.serviceCalls + counts.serviceCalls,
      serviceCorrect: s.serviceCorrect + counts.serviceCorrect,
      worksheets: s.worksheets + counts.worksheets,
      tests: s.tests + counts.tests,
      assistant: s.assistant + counts.assistant,
    });
  }
  return [...by.values()].sort((a, b) => b.lastSeen - a.lastSeen);
}

export function toCsv(events: ActivityEvent[]): string {
  const esc = (v: string | number): string => `"${String(v).replace(/"/g, '""')}"`;
  const head = "time,tech,event,path,detail";
  const rows = events.map((e) => [new Date(e.at).toISOString(), e.tech, e.event, e.path, e.detail].map(esc).join(","));
  return [head, ...rows].join("\n");
}

export const EVENT_LABEL: Record<string, string> = {
  page: "Opened page",
  "gate-accept": "Accepted shop rules",
  "rig-unit": "Picked rig unit",
  "service-call": "Service call",
  "apprentice-worksheet": "Worksheet turned in",
  "apprentice-test": "Test graded",
  assistant: "Asked the assistant",
  "epa-practice": "EPA 608 practice graded",
};
