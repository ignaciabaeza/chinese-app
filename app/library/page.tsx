"use client";

// Library: search the dictionary (lilac hero with the reader), the user's
// decks, then the reference tools. Search goes to /vocab?q=…

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { ReaderIllustration } from "@/components/Illustrations";
import { Arrow } from "@/components/ui";

interface DeckSummary { id: number; name: string; card_count: number }

const TOOLS = [
  { href: "/vocab",   hanzi: "词", title: "Dictionary", sub: "Every HSK word with meanings, examples, audio and stroke order" },
  { href: "/reader",  hanzi: "读", title: "Reader",     sub: "Tap-to-read lesson texts or paste your own" },
  { href: "/grammar", hanzi: "法", title: "Grammar",    sub: "Grammar points by level, with sentence-building drills" },
  { href: "/guide",   hanzi: "导", title: "How to use", sub: "A short guide to the app and how review works" },
];
const DECK_COLORS = ["bg-lilac", "bg-orange", "bg-lime", "bg-ink"];

export default function LibraryPage() {
  const { user, loading } = useAuth();
  const [decks, setDecks] = useState<DeckSummary[] | null>(null);

  useEffect(() => {
    if (loading || !user) return;
    let cancelled = false;
    fetch("/api/decks")
      .then((r) => (r.ok ? r.json() : { decks: [] }))
      .then((d) => { if (!cancelled) setDecks(d.decks ?? []); })
      .catch(() => { if (!cancelled) setDecks([]); });
    return () => { cancelled = true; };
  }, [user, loading]);

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 md:gap-8">
      <section className="grid items-end overflow-hidden md:grid-cols-2 md:rounded-hero md:bg-lilac md:px-10 md:pt-10 md:text-on-color">
        <div className="flex flex-col gap-4 md:gap-6 md:self-center md:pb-10">
          <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">Library</h1>
          <form action="/vocab" role="search" className="relative">
            <label htmlFor="library-search" className="sr-only">Search the dictionary</label>
            <svg className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-ink-soft" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <input id="library-search" name="q" type="search" placeholder="Search hanzi, pinyin or English"
              className="min-h-[56px] w-full rounded-full border-2 border-line bg-surface pl-14 pr-5 text-[16px] text-ink focus:border-lilac md:max-w-[520px] md:bg-paper" />
          </form>
        </div>
        <div className="mx-auto hidden w-full max-w-[260px] md:block"><ReaderIllustration label="" /></div>
      </section>

      {user && (
        <section className="flex flex-col gap-3" aria-labelledby="my-decks">
          <h2 id="my-decks" className="font-display text-[22px] md:text-[28px]">My decks</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {decks === null && [0, 1].map((i) => <div key={i} className="skeleton h-[104px] !rounded-tile md:h-[132px]" />)}
            {decks?.map((d, i) => (
              <Link key={d.id} href={`/flashcards/decks/${d.id}`}
                className={`flex min-h-[104px] flex-col justify-between gap-3 rounded-tile p-[18px] text-on-color md:min-h-[132px] ${DECK_COLORS[i % DECK_COLORS.length]}`}>
                <span className="break-words font-display text-[20px] leading-[1.15]">{d.name}</span>
                <span className="text-[14px] font-semibold">{d.card_count} word{d.card_count === 1 ? "" : "s"}</span>
              </Link>
            ))}
            {decks && (
              <Link href="/flashcards" className="flex min-h-[104px] flex-col justify-between gap-3 rounded-tile border-2 border-dashed border-line p-[18px] hover:border-ink md:min-h-[132px]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                <span className="text-[15px] font-bold">New deck</span>
              </Link>
            )}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="tools">
        <h2 id="tools" className="font-display text-[22px] md:text-[28px]">Look things up</h2>
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          {TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className="flex min-h-[88px] items-center gap-4 rounded-tile bg-surface p-4 hover:bg-line">
              <span lang="zh-CN" className="flex h-14 w-14 flex-none items-center justify-center rounded-[18px] bg-ink font-hanzi text-[30px] font-bold text-on-color">{t.hanzi}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[20px] leading-[1.15]">{t.title}</span>
                <span className="block text-[14px] text-ink-soft">{t.sub}</span>
              </span>
              <Arrow />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
