import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join, normalize, sep } from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { nasGuard, shareRoot } from "@/lib/nas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Folders techs may read manuals from — nothing else on the share. */
const ALLOWED_TOPDIRS = ["Manuals", "Knowledge Base", "Dometic - Class Mar 2026"];

const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const rel = url.searchParams.get("p") ?? "";
  const clean = normalize(rel).replace(/^([/\\])+/, "");
  if (!clean || clean.includes("..")) {
    return NextResponse.json({ error: "Bad path" }, { status: 400 });
  }
  const top = clean.split(sep)[0];
  if (!ALLOWED_TOPDIRS.includes(top)) {
    return NextResponse.json({ error: "Not a manual folder" }, { status: 403 });
  }
  const ext = clean.slice(clean.lastIndexOf(".")).toLowerCase();
  const type = TYPES[ext];
  if (!type) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
  }

  try {
    const root = await nasGuard(shareRoot());
    const full = join(root, clean);
    const info = await nasGuard(stat(full));
    if (!info.isFile()) throw new Error("not a file");
    const stream = Readable.toWeb(createReadStream(full)) as ReadableStream;
    return new Response(stream, {
      headers: {
        "Content-Type": type,
        "Content-Length": String(info.size),
        "Content-Disposition": `inline; filename="${clean.split(sep).pop()}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Manual not reachable right now — NAS may be offline." },
      { status: 502 },
    );
  }
}
