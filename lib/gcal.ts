import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { DayEvent } from "./calendar-match";

/**
 * Minimal Google Calendar client for the tech portal.
 *
 * Reuses Boogie-Bot's OAuth token file (same Mac, same calendar) but never
 * writes it back — refreshed access tokens live only in this process, so the
 * bot's own refresh cycle is never interfered with.
 */

const TOKEN_PATH = join(homedir(), "Boogie-Bot", "data", "gcal_token.json");
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const CALENDAR_BASE = "https://www.googleapis.com/calendar/v3";

interface TokenFile {
  access_token: string;
  refresh_token: string;
  client_id: string;
  client_secret: string;
  expires_at: number;
}

let cached: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  const now = Date.now() / 1000;
  if (cached && cached.expiresAt - 60 > now) return cached.token;

  const file = JSON.parse(await readFile(TOKEN_PATH, "utf-8")) as TokenFile;
  if (file.expires_at - 60 > now) {
    cached = { token: file.access_token, expiresAt: file.expires_at };
    return file.access_token;
  }

  const resp = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: file.client_id,
      client_secret: file.client_secret,
      refresh_token: file.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!resp.ok) {
    throw new Error(`Calendar auth refresh failed (${resp.status})`);
  }
  const data = (await resp.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, expiresAt: now + data.expires_in };
  return data.access_token;
}


/** RFC3339 offset for a calendar date in the shop's time zone (EST or EDT as the date falls). */
function easternOffset(date: string): string {
  const probe = new Date(`${date}T12:00:00Z`);
  const part = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", timeZoneName: "longOffset" })
    .formatToParts(probe)
    .find((x) => x.type === "timeZoneName")?.value ?? "GMT-05:00";
  const m = /([+-]\d{2}:\d{2})/.exec(part);
  return m ? m[1] : "-05:00";
}

/** Every event on one calendar day, oldest first. Read-only. */
export async function listEventsOn(date: string): Promise<DayEvent[]> {
  const token = await getAccessToken();
  const off = easternOffset(date);
  const q = new URLSearchParams({
    timeMin: `${date}T00:00:00${off}`,
    timeMax: `${date}T23:59:59${off}`,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "100",
  });
  const resp = await fetch(`${CALENDAR_BASE}/calendars/primary/events?${q}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!resp.ok) throw new Error(`Calendar list failed (${resp.status})`);
  const data = (await resp.json()) as { items?: { id: string; summary?: string; description?: string; colorId?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string } }[] };
  return (data.items ?? []).map((e) => ({
    id: e.id,
    summary: e.summary ?? "",
    description: e.description ?? "",
    start: e.start?.dateTime ?? e.start?.date ?? "",
    end: e.end?.dateTime ?? e.end?.date ?? "",
    colorId: e.colorId,
  }));
}

export interface EventPatch {
  summary?: string;
  description?: string;
  colorId?: string;
}

/** Change title, body or color only. Start and end are never sent, so the scheduled time stays exactly as the office set it. */
export async function patchCalendarEvent(id: string, patch: EventPatch): Promise<{ id: string; htmlLink: string }> {
  const token = await getAccessToken();
  const resp = await fetch(`${CALENDAR_BASE}/calendars/primary/events/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Calendar event update failed (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = (await resp.json()) as { id: string; htmlLink?: string };
  return { id: data.id, htmlLink: data.htmlLink ?? "" };
}

export interface NewEvent {
  title: string;
  description: string;
  startISO: string;
  endISO: string;
  colorId?: string;
}

export async function createCalendarEvent(ev: NewEvent): Promise<{ id: string; htmlLink: string }> {
  const token = await getAccessToken();
  const body: Record<string, unknown> = {
    summary: ev.title,
    description: ev.description,
    start: { dateTime: ev.startISO, timeZone: "America/New_York" },
    end: { dateTime: ev.endISO, timeZone: "America/New_York" },
  };
  if (ev.colorId) body.colorId = ev.colorId;

  const resp = await fetch(`${CALENDAR_BASE}/calendars/primary/events`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Calendar event create failed (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = (await resp.json()) as { id: string; htmlLink?: string };
  return { id: data.id, htmlLink: data.htmlLink ?? "" };
}
