import { NextResponse } from "next/server";
import { appendSubmission, loadSubmissions, parseSubmission } from "@/lib/apprentice-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const store = await loadSubmissions();
  return NextResponse.json({ success: true, submissions: store.submissions });
}

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Bad request" }, { status: 400 });
  }
  const parsed = parseSubmission(body);
  if ("error" in parsed) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
  try {
    await appendSubmission(parsed.submission);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "write failed";
    return NextResponse.json({ success: false, error: `Could not save: ${msg}` }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
