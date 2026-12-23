import { NextResponse } from "next/server";
import { nasGuard, resolveVessel } from "@/lib/nas";
import { batchFiles, savePhotoBatch } from "@/lib/photo-save";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_FILE_BYTES = 100 * 1024 * 1024; // videos allowed here

const NAS_DOWN = "Couldn't reach the boat files right now — try again at the shop or send to office chat.";

export async function POST(req: Request): Promise<NextResponse> {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Expected form data" }, { status: 400 });
  }

  let vessel = String(form.get("vessel") ?? "").trim();
  if (!vessel) {
    return NextResponse.json({ ok: false, error: "Boat name is required" }, { status: 400 });
  }
  const createNew = String(form.get("createNew") ?? "") === "true";

  // Never create a boat folder silently — typo protection.
  if (!createNew) {
    try {
      const res = await nasGuard(resolveVessel(vessel));
      if (res.kind === "exact") {
        vessel = res.name; // canonical folder name
      } else {
        return NextResponse.json(
          {
            ok: false,
            needsResolution: true,
            suggestions: res.kind === "suggest" ? res.suggestions : [],
            typed: vessel,
          },
          { status: 409 },
        );
      }
    } catch (e) {
      console.error("photos: vessel resolution failed", e);
      return NextResponse.json({ ok: false, error: NAS_DOWN }, { status: 502 });
    }
  }

  // Each photo carries its own label and destination folder; see lib/photo-batch.ts.
  const { files, skipped } = batchFiles(form, MAX_FILE_BYTES);
  if (files.length === 0) {
    return NextResponse.json({ ok: false, error: "No files attached" }, { status: 400 });
  }

  try {
    const result = await savePhotoBatch(vessel, form, files, createNew);
    return NextResponse.json({ ok: true, vessel, skipped, ...result });
  } catch (e) {
    console.error("photos: NAS save failed", e);
    return NextResponse.json({ ok: false, error: NAS_DOWN }, { status: 502 });
  }
}
