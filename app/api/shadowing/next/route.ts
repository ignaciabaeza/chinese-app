import { NextRequest, NextResponse } from "next/server";
import { pickShadowingWord } from "@/lib/listening";
import { parseStudyLevel } from "@/lib/leitner-rules";

/**
 * GET /api/shadowing/next?level=1..5&exclude=123
 * A random study-list word with audio for shadowing: from one HSK level, or
 * from HSK 1–5 when `level` is missing or "all".
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const excludeParam = url.searchParams.get("exclude");
  const excludeId = excludeParam && /^\d{1,9}$/.test(excludeParam) ? Number(excludeParam) : undefined;
  const level = parseStudyLevel(url.searchParams.get("level"));
  const word = await pickShadowingWord(level, excludeId);
  if (!word) return NextResponse.json({ error: "No words with audio for this level yet." }, { status: 404 });
  return NextResponse.json(word);
}
