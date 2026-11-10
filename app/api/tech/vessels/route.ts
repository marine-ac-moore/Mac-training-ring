import { NextResponse } from "next/server";
import { listVessels, nasGuard } from "@/lib/nas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const vessels = await nasGuard(listVessels());
    return NextResponse.json({ vessels });
  } catch {
    // NAS unmounted — the form still works, just without autocomplete.
    return NextResponse.json({ vessels: [] });
  }
}
