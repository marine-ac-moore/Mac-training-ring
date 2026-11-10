import { NextResponse } from "next/server";
import { nasGuard, resolveVessel, savePhotos, type TechSubfolder } from "@/lib/nas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_FILES = 30;
const MAX_FILE_BYTES = 100 * 1024 * 1024; // videos allowed here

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
      return NextResponse.json(
        { ok: false, error: "Couldn't reach the boat files right now — try again at the shop or send to office chat." },
        { status: 502 },
      );
    }
  }

  const subKind = String(form.get("photoFolder") ?? "evidence");
  const subName = String(form.get("photoFolderName") ?? "");
  const sub: TechSubfolder =
    subKind === "spec"
      ? { kind: "spec", unit: subName || "unit" }
      : subKind === "job"
        ? { kind: "job", name: subName || "Job photos" }
        : { kind: "evidence" };

  const files = form
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0 && f.size <= MAX_FILE_BYTES)
    .slice(0, MAX_FILES);
  if (files.length === 0) {
    return NextResponse.json({ ok: false, error: "No files attached" }, { status: 400 });
  }

  try {
    const buffers = [] as { name: string; data: Buffer }[];
    for (const f of files) {
      buffers.push({ name: f.name, data: Buffer.from(await f.arrayBuffer()) });
    }
    const saved = await nasGuard(savePhotos(vessel, sub, buffers, createNew));
    return NextResponse.json({ ok: true, saved: saved.saved.length, folder: saved.folder });
  } catch (e) {
    console.error("photos: NAS save failed", e);
    return NextResponse.json(
      { ok: false, error: "Couldn't reach the boat files right now — try again at the shop or send to office chat." },
      { status: 502 },
    );
  }
}
