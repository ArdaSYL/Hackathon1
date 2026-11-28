import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** EXM-03 — server clock for the exam countdown. */
export function GET() {
  return NextResponse.json(
    { now: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
