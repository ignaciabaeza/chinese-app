// Illustrated Practice tiles (Practice hub, and the Practice row on Learn
// for desktop). Illustrations sit on the tile's bottom edge; the tile clips
// them (overflow hidden) because arms and leaves leave the drawing on purpose.

import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { BrushIllustration, CardsIllustration, ListenIllustration, SpeakIllustration } from "@/components/Illustrations";

type Illo = ComponentType<Omit<SVGProps<SVGSVGElement>, "children" | "viewBox"> & { label?: string }>;

export interface PracticeTool {
  href: string;
  title: string;
  sub: string;
  bg: string;          // Tailwind background class (lime / lilac / orange / white)
  Illustration: Illo;
}

export const REVIEW: PracticeTool = { href: "/review", title: "Review", sub: "Recognition and listening, due today", bg: "bg-orange", Illustration: CardsIllustration };
export const DRILLS: PracticeTool[] = [
  { href: "/writing",   title: "Writing",   sub: "Stroke order for the words you study", bg: "bg-lilac", Illustration: BrushIllustration },
  { href: "/listening", title: "Listening", sub: "Dictation and tone drills",            bg: "bg-ink",   Illustration: ListenIllustration },
  { href: "/shadowing", title: "Shadowing", sub: "Hear it, record yourself, compare",    bg: "bg-lime",  Illustration: SpeakIllustration },
];

export function PracticeTile({ tool, badge, tall = false }: { tool: PracticeTool; badge?: string; tall?: boolean }) {
  const { Illustration } = tool;
  return (
    <Link
      href={tool.href}
      className={`relative flex flex-col justify-between gap-2.5 overflow-hidden rounded-tile text-on-color ${tool.bg} ${tall ? "min-h-[300px]" : "min-h-[280px]"}`}
    >
      <span className="flex flex-col gap-1 px-4 pt-4 md:px-5 md:pt-5">
        <span className="font-display text-[22px] leading-[1.1] md:text-[28px]">{tool.title}</span>
        <span className="text-[14px] font-semibold leading-[1.3] md:text-[15px]">{tool.sub}</span>
      </span>
      {badge && (
        <span className="absolute right-3.5 top-3.5 rounded-full bg-paper px-3 py-1 text-[13px] font-bold text-ink">{badge}</span>
      )}
      <span className="mx-auto block w-full max-w-[260px]">
        <Illustration label="" />
      </span>
    </Link>
  );
}

/** Flashcards has no drawing: a plain tile with an arrow. */
export function FlashcardsTile() {
  return (
    <Link href="/flashcards" className="flex min-h-[72px] items-center justify-between gap-3 rounded-tile bg-surface px-5 py-4 text-ink hover:bg-line">
      <span>
        <span className="block font-display text-[22px] leading-[1.1]">Flashcards</span>
        <span className="block text-[14px] font-semibold text-ink-soft">Shuffle an HSK deck or build your own: answers count as review</span>
      </span>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    </Link>
  );
}
