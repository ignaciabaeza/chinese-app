import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest } from "@/lib/auth";
import { bulkAddCards } from "@/lib/decks";
import { MAX_BULK_ITEMS, parseBulkText } from "@/lib/deck-bulk";

/**
 * POST /api/decks/[id]/cards/bulk
 *   body: { text: string, commit?: boolean }
 * Parses a pasted list (lib/deck-bulk.ts) and previews (commit false, default)
 * or adds it. → { items: BulkResultItem[], added: DeckCard[] }.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return NextResponse.json({ error: "Deck not found" }, { status: 404 });

  let body: { text?: unknown; commit?: unknown };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (typeof body.text !== "string" || body.text.length > 50_000) {
    return NextResponse.json({ error: "Paste a list of words." }, { status: 400 });
  }

  const items = parseBulkText(body.text);
  if (items.length === 0) return NextResponse.json({ error: "No Chinese words found in that text." }, { status: 400 });
  if (items.length > MAX_BULK_ITEMS) {
    return NextResponse.json({ error: `That's ${items.length} words — paste up to ${MAX_BULK_ITEMS} at a time.` }, { status: 400 });
  }

  const result = await bulkAddCards(auth.userId, Number(id), items, body.commit === true);
  if (!result) return NextResponse.json({ error: "Deck not found" }, { status: 404 });
  return NextResponse.json(result);
}
