import { NextResponse } from "next/server";
import { decide, matchEvents, officeNotes, type DayEvent, type MatchedEvent } from "@/lib/calendar-match";
import { createCalendarEvent, listEventsOn, patchCalendarEvent } from "@/lib/gcal";
import { deductFromTruck } from "@/lib/inventory";
import { nasGuard, resolveVessel, savePhotos, type TechSubfolder } from "@/lib/nas";
import {
  buildDescription,
  eventTitle,
  markTitle,
  TECH_COLOR,
  type Paperwork,
} from "@/lib/paperwork";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_PHOTOS = 20;
const MAX_PHOTO_BYTES = 25 * 1024 * 1024;

const NEW_EVENT_MINUTES = 60;

/** Only the fields the tech may see; descriptions stay on the server. */
function publicEvent(m: MatchedEvent): { id: string; summary: string; start: string; end: string; match: MatchedEvent["match"]; alreadyFiled: boolean } {
  return { id: m.id, summary: m.summary, start: m.start, end: m.end, match: m.match, alreadyFiled: m.alreadyFiled };
}

/** Paperwork into the scheduled event: title keeps its name (plus ✅ when ready to bill), body gets the template, time untouched. */
async function attachToEvent(ev: DayEvent, p: Paperwork): Promise<{ id: string }> {
  const color = TECH_COLOR[p.tech];
  return patchCalendarEvent(ev.id, {
    summary: markTitle(ev.summary, p.readyToBill),
    description: buildDescription(p, officeNotes(ev.description)),
    // An uncolored (upcoming) event takes the tech's color; any color the office chose stays.
    ...(ev.colorId || !color ? {} : { colorId: color }),
  });
}

/** No scheduled event for this boat today: a one-hour block at the tech's start time, so it does not swallow the day view. */
async function createNewEvent(p: Paperwork): Promise<{ id: string }> {
  const [h, m] = p.startTime.split(":").map(Number);
  const endMin = Math.min(h * 60 + m + NEW_EVENT_MINUTES, 23 * 60 + 59);
  const endTime = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
  return createCalendarEvent({
    title: eventTitle(p),
    description: buildDescription(p),
    startISO: `${p.date}T${p.startTime}:00`,
    endISO: `${p.date}T${endTime}:00`,
    colorId: TECH_COLOR[p.tech],
  });
}

function bad(message: string, status = 400): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status });
}

function parsePaperwork(raw: string): Paperwork | null {
  try {
    const p = JSON.parse(raw) as Paperwork;
    if (!p.vessel?.trim() || !p.date || !p.startTime || !p.endTime) return null;
    if (!p.jobDescription?.trim()) return null;
    if (!Array.isArray(p.parts)) p.parts = [];
    return p;
  } catch {
    return null;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Expected multipart form data");
  }

  const paperwork = parsePaperwork(String(form.get("paperwork") ?? ""));
  if (!paperwork) {
    return bad("Missing required fields (vessel, date, times, job description)");
  }
  const createNew = String(form.get("createNew") ?? "") === "true";

  // Resolve the boat against existing folders so one boat = one name
  // everywhere (calendar title AND NAS folder). Never silently create.
  if (!createNew) {
    try {
      const res = await nasGuard(resolveVessel(paperwork.vessel));
      if (res.kind === "exact") {
        paperwork.vessel = res.name;
      } else {
        return NextResponse.json(
          {
            ok: false,
            needsResolution: true,
            suggestions: res.kind === "suggest" ? res.suggestions : [],
            typed: paperwork.vessel,
          },
          { status: 409 },
        );
      }
    } catch (e) {
      // NAS unreachable — don't block the calendar write over it.
      console.error("paperwork: vessel resolution skipped (NAS unreachable)", e);
    }
  }

  // --- 1. Calendar event (the system of record) ---
  // The office schedules the job; the tech's paperwork goes INTO that event. Its start and end are never changed.
  // If the day holds a near-miss name, two candidates, or paperwork already filed, the tech is asked before anything is touched.
  const eventChoice = String(form.get("eventChoice") ?? "");
  let eventId: string;
  let filed: "attached" | "created";
  try {
    if (eventChoice && eventChoice !== "new") {
      const chosen = (await listEventsOn(paperwork.date)).find((e) => e.id === eventChoice);
      if (!chosen) return bad("That calendar event is no longer on that day. Reload and file again.", 409);
      eventId = (await attachToEvent(chosen, paperwork)).id;
      filed = "attached";
    } else if (eventChoice === "new") {
      eventId = (await createNewEvent(paperwork)).id;
      filed = "created";
    } else {
      const matches = matchEvents(paperwork.vessel, await listEventsOn(paperwork.date));
      const plan = decide(matches);
      if (plan.action === "ask") {
        return NextResponse.json(
          { ok: false, needsEventChoice: true, typed: paperwork.vessel, date: paperwork.date, events: matches.map(publicEvent) },
          { status: 409 },
        );
      }
      if (plan.action === "attach") {
        eventId = (await attachToEvent(plan.event, paperwork)).id;
        filed = "attached";
      } else {
        eventId = (await createNewEvent(paperwork)).id;
        filed = "created";
      }
    }
  } catch (e) {
    console.error("paperwork: calendar write failed", e);
    return bad("Couldn't save to the calendar — paperwork NOT filed. Try again or call the office.", 502);
  }

  // --- 2. Photos → NAS (best-effort; calendar already saved) ---
  const files = form
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0)
    .slice(0, MAX_PHOTOS);

  let photoResult: { saved: number; error?: string } = { saved: 0 };
  if (files.length > 0) {
    const subKind = String(form.get("photoFolder") ?? "evidence");
    const subName = String(form.get("photoFolderName") ?? "");
    const sub: TechSubfolder =
      subKind === "spec"
        ? { kind: "spec", unit: subName || "unit" }
        : subKind === "job"
          ? { kind: "job", name: subName || "Job photos" }
          : { kind: "evidence" };
    try {
      const buffers = [] as { name: string; data: Buffer }[];
      for (const f of files) {
        if (f.size > MAX_PHOTO_BYTES) continue;
        buffers.push({ name: f.name, data: Buffer.from(await f.arrayBuffer()) });
      }
      const saved = await nasGuard(savePhotos(paperwork.vessel, sub, buffers, createNew));
      photoResult = { saved: saved.saved.length };
    } catch (e) {
      console.error("paperwork: photo save failed", e);
      photoResult = {
        saved: 0,
        error: "Paperwork saved, but photos couldn't reach the NAS — send them to the office chat.",
      };
    }
  }

  // --- 3. Inventory: parts used come off this tech's truck (best-effort) ---
  let deducted: { name: string; qty: number; nowOnHand: number }[] = [];
  try {
    deducted = await deductFromTruck(paperwork.tech, paperwork.parts);
  } catch (e) {
    console.error("paperwork: inventory deduct failed", e);
  }

  return NextResponse.json({ ok: true, eventId, filed, photos: photoResult, deducted });
}
