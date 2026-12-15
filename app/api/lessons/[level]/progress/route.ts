import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest } from "@/lib/auth";
import { getLevelProgress } from "@/lib/lessons";

/**
 * GET /api/lessons/[level]/progress
 * → { progress: { [lessonNumber]: StepKey[] } } for the signed-in user
 * (empty when signed out). Drives the Learn page's path and Continue card.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ level: string }> }) {
  const { level } = await params;
  if (!/^[1-6]$/.test(level)) return NextResponse.json({ error: "Unknown level" }, { status: 400 });
  const auth = getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ progress: {} });
  return NextResponse.json({ progress: await getLevelProgress(auth.userId, Number(level)) });
}
