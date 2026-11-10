import { NextResponse } from "next/server";
import { createCalendarEvent } from "@/lib/gcal";
import { deductFromTruck } from "@/lib/inventory";
import { nasGuard, resolveVessel, savePhotos, type TechSubfolder } from "@/lib/nas";
import {
  buildDescription,
  eventTitle,
  TECH_COLOR,
  type Paperwork,
} from "@/lib/paperwork";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_PHOTOS = 20;
const MAX_PHOTO_BYTES = 25 * 1024 * 1024;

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
  let eventId: string;
  try {
    const created = await createCalendarEvent({
      title: eventTitle(paperwork),
      description: buildDescription(paperwork),
      startISO: `${paperwork.date}T${paperwork.startTime}:00`,
      endISO: `${paperwork.date}T${paperwork.endTime}:00`,
      colorId: TECH_COLOR[paperwork.tech],
    });
    eventId = created.id;
  } catch (e) {
    console.error("paperwork: calendar create failed", e);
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

  return NextResponse.json({ ok: true, eventId, photos: photoResult, deducted });
}
