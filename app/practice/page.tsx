"use client";

// Practice hub. Review goes first and shows how many cards are due; then the
// drills as illustrated tiles, then Flashcards (no drawing).

import { CardsIllustration } from "@/components/Illustrations";
import { DRILLS, FlashcardsTile, PracticeTile, REVIEW } from "@/components/PracticeTiles";
import { Arrow, ButtonLink } from "@/components/ui";
import { useDashboard } from "@/lib/use-dashboard";

export default function PracticePage() {
  const dash = useDashboard();
  const reviewDue = dash ? dash.recognition.due_now + dash.listening.due_now : 0;
  const writingDue = dash?.writing.due_now ?? 0;

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-3.5 md:gap-6">
      <div>
        <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">Practice</h1>
        <p className="mt-1 text-[16px] text-ink-soft md:mt-3 md:text-[18px]">Review what&apos;s due first, then drill</p>
      </div>

      {/* Desktop: Review as a wide orange hero */}
      <section className="hidden grid-cols-2 items-end gap-8 overflow-hidden rounded-hero bg-orange px-10 pt-10 text-on-color md:grid">
        <div className="flex flex-col gap-4 self-center pb-10">
          <h2 className="font-display text-[44px] leading-[1.1]">
            {reviewDue > 0 ? `${reviewDue} card${reviewDue === 1 ? "" : "s"} due today` : "Review"}
          </h2>
          <p className="text-[18px] font-semibold">{reviewDue > 0 ? "Recognition and listening" : "No cards due right now. Your next review will show up here."}</p>
          <div><ButtonLink href="/review" tone="dark"><span>{reviewDue > 0 ? "Start" : "Open review"}</span> <Arrow /></ButtonLink></div>
        </div>
        <div className="mx-auto w-full max-w-[340px]"><CardsIllustration label="" /></div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <div className="md:hidden"><PracticeTile tool={REVIEW} badge={reviewDue > 0 ? `${reviewDue} due` : undefined} /></div>
        {DRILLS.map((t) => (
          <PracticeTile key={t.href} tool={t} badge={t.href === "/writing" && writingDue > 0 ? `${writingDue} due` : undefined} tall />
        ))}
      </div>
      <FlashcardsTile />
    </div>
  );
}
