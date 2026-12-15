"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface DeckSummary {
  id: number;
  name: string;
  card_count: number;
}

/**
 * "Study from": the HSK word list (null) or one of the signed-in user's decks.
 * Used by every study page so a deck can be reviewed, written and listened to
 * with the same Leitner boxes.
 */
export default function DeckPicker({
  value, onChange, hskLabel = "HSK 1–5 words",
}: {
  value: number | null;
  onChange: (deckId: number | null) => void;
  hskLabel?: string;
}) {
  const [decks, setDecks] = useState<DeckSummary[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/decks")
      .then((res) => (res.ok ? res.json() : { decks: [] }))
      .then((data) => { if (!cancelled) setDecks(data.decks ?? []); })
      .catch(() => { if (!cancelled) setDecks([]); });
    return () => { cancelled = true; };
  }, []);

  if (decks === null) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor="deck-picker" className="text-[15px] font-bold text-ink">Study from</label>
        <Link href="/flashcards" className="text-[13px] font-semibold text-ink-soft hover:text-ink">
          {decks.length === 0 ? "Build your own deck →" : "Manage decks →"}
        </Link>
      </div>
      <div className="relative">
        <select
          id="deck-picker"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
          className="min-h-[48px] w-full appearance-none rounded-full border-2 border-line bg-surface pl-5 pr-11 text-[16px] font-semibold text-ink focus:border-lilac"
        >
          <option value="">{hskLabel}</option>
          {decks.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} · {d.card_count} word{d.card_count === 1 ? "" : "s"}
            </option>
          ))}
          {/* A ?deck= link to a deck that isn't in the list (deleted, someone else's). */}
          {value != null && !decks.some((d) => d.id === value) && <option value={value}>Unknown deck</option>}
        </select>
        <svg className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </div>
    </div>
  );
}
