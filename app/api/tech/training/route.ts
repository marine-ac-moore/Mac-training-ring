import { NextResponse } from "next/server";
import { appendResult, loadTrainingLog, parseResult } from "@/lib/training-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const log = await loadTrainingLog();
  return NextResponse.json({ success: true, results: log.results });
}

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Bad request" }, { status: 400 });
  }
  const parsed = parseResult(body);
  if ("error" in parsed) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
  try {
    await appendResult(parsed.result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "write failed";
    return NextResponse.json({ success: false, error: `Could not save result: ${msg}` }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
