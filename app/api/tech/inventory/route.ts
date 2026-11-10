import { NextResponse } from "next/server";
import { adjust, loadInventory, LOCATIONS, type Location } from "@/lib/inventory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const inv = await loadInventory();
  return NextResponse.json({ parts: inv.parts });
}

interface AdjustBody {
  partId: string;
  location: Location;
  delta?: number;
  set?: number;
  setPar?: number;
  by?: string;
  note?: string;
}

export async function POST(req: Request): Promise<NextResponse> {
  let body: AdjustBody;
  try {
    body = (await req.json()) as AdjustBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  if (!body.partId || !LOCATIONS.includes(body.location)) {
    return NextResponse.json({ ok: false, error: "Missing part or location" }, { status: 400 });
  }
  try {
    const part = await adjust({
      partId: body.partId,
      location: body.location,
      delta: body.delta,
      set: body.set,
      setPar: body.setPar,
      by: body.by || "unknown",
      note: body.note,
    });
    return NextResponse.json({ ok: true, part });
  } catch (e) {
    console.error("inventory adjust failed", e);
    return NextResponse.json({ ok: false, error: "Adjustment failed" }, { status: 500 });
  }
}
