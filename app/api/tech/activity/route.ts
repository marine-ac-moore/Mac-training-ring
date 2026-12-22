import { NextResponse } from "next/server";
import { appendEvent, isAdmin, loadActivity, parseEvent } from "@/lib/activity-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Admin only: the full usage log. */
export async function GET(req: Request): Promise<NextResponse> {
  const auth = isAdmin(req);
  if (auth === "unset") return NextResponse.json({ success: false, error: "Admin PIN is not configured on the server" }, { status: 503 });
  if (auth === "no") return NextResponse.json({ success: false, error: "Wrong PIN" }, { status: 401 });
  const log = await loadActivity();
  return NextResponse.json({ success: true, events: log.events });
}

/** Any tech: record one event. */
export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Bad request" }, { status: 400 });
  }
  const parsed = parseEvent(body);
  if ("error" in parsed) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
  try {
    await appendEvent(parsed.event);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "write failed";
    return NextResponse.json({ success: false, error: `Could not save: ${msg}` }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
