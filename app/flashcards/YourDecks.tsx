"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Notice } from "@/components/StudyScreens";
import { Button } from "@/components/ui";

interface DeckSummary {
  id: number;
  name: string;
  card_count: number;
}

/** "Your decks" on the /flashcards setup screen: list + "Create your own deck". */
export default function YourDecks() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [decks, setDecks] = useState<DeckSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch("/api/decks")
      .then(async (res) => {
        if (!res.ok) throw new Error(`Couldn't load your decks (${res.status}).`);
        const data = await res.json();
        if (!cancelled) setDecks(data.decks);
      })
      .catch((e: Error) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [user]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Couldn't create the deck (${res.status}).`);
      router.push(`/flashcards/decks/${data.id}`);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  if (loading) return null;

  return (
    <section className="space-y-3">
      <h2 className="font-display text-[24px]">Your decks</h2>

      {!user ? (
        <div className="rounded-tile bg-surface p-5 text-[15px] font-medium text-ink-soft">
          <Link href="/auth" className="font-bold text-lilac underline underline-offset-4">Sign in</Link> to create your own decks with the words you&apos;re learning.
        </div>
      ) : (
        <>
          {decks?.length === 0 && !creating && (
            <p className="rounded-tile bg-surface p-5 text-[15px] font-medium text-ink-soft">No decks yet. Make one with the words you&apos;re learning.</p>
          )}
          {decks?.map((d) => (
            <div key={d.id} className="flex items-center gap-3 rounded-tile bg-surface p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17px] font-bold text-ink">{d.name}</p>
                <p className="text-[14px] font-medium text-ink-soft">
                  {d.card_count} word{d.card_count === 1 ? "" : "s"}
                </p>
              </div>
              <Link
                href={`/flashcards/decks/${d.id}`}
                className="inline-flex min-h-[44px] items-center rounded-full bg-line px-4 text-[14px] font-bold text-ink"
              >
                Edit
              </Link>
              {d.card_count > 0 && (
                <Link
                  href={`/flashcards?deck=${d.id}`}
                  className="inline-flex min-h-[44px] items-center rounded-full bg-lilac px-4 text-[14px] font-bold text-on-color"
                >
                  Study
                </Link>
              )}
            </div>
          ))}

          {creating ? (
            <form onSubmit={create} className="flex flex-wrap gap-2 rounded-tile bg-surface p-3">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                placeholder="Deck name, e.g. Food words"
                aria-label="Deck name"
                className="input-parchment min-h-[48px] min-w-0 flex-1"
              />
              <Button type="submit" disabled={saving || !name.trim()} className="!min-h-[48px]">
                {saving ? "Creating…" : "Create"}
              </Button>
              <button
                type="button"
                onClick={() => { setCreating(false); setName(""); }}
                className="min-h-[48px] px-3 text-[15px] font-bold text-ink-soft"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              onClick={() => setCreating(true)}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-tile border-2 border-dashed border-lilac text-[16px] font-bold text-lilac"
            >
              <span aria-hidden="true" className="text-[20px] leading-none">+</span> Create your own deck
            </button>
          )}

          {error && <Notice kind="error">{error}</Notice>}
        </>
      )}
    </section>
  );
}
