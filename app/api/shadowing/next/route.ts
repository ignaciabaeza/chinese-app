import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest } from "@/lib/auth";
import { getDeck } from "@/lib/decks";
import { pickShadowingWord } from "@/lib/listening";
import { parseStudyLevel } from "@/lib/leitner-rules";

/**
 * GET /api/shadowing/next?level=1..5&deck=12&exclude=123
 * A random word with audio for shadowing: from one of the signed-in user's
 * decks, one HSK level, or HSK 1–5 when `level` is missing or "all".
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const excludeParam = url.searchParams.get("exclude");
  const excludeId = excludeParam && /^\d{1,9}$/.test(excludeParam) ? Number(excludeParam) : undefined;
  const deckParam = url.searchParams.get("deck");
  let deckId: number | null = null;
  if (deckParam) {
    const auth = getAuthFromRequest(request);
    if (!auth) return NextResponse.json({ error: "Sign in to study your decks." }, { status: 401 });
    const deck = /^\d{1,9}$/.test(deckParam) ? await getDeck(auth.userId, Number(deckParam)) : null;
    if (!deck) return NextResponse.json({ error: "Deck not found" }, { status: 404 });
    deckId = deck.id;
  }
  const level = deckId ? null : parseStudyLevel(url.searchParams.get("level"));
  const word = await pickShadowingWord(level, excludeId, deckId);
  if (!word) {
    return NextResponse.json(
      { error: deckId ? "None of this deck's words have audio yet." : "No words with audio for this level yet." },
      { status: 404 },
    );
  }
  return NextResponse.json(word);
}
