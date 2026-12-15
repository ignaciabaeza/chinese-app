import Link from "next/link";
import { getLessonSummaries } from "@/lib/content";
import type { HSKLevel } from "@/lib/types";
import { PainterIllustration } from "@/components/Illustrations";
import { Arrow } from "@/components/ui";

const LEVELS: { level: HSKLevel; words: number; hours: string }[] = [
  { level: 1, words: 150,  hours: "30–34" },
  { level: 2, words: 300,  hours: "30–36" },
  { level: 3, words: 600,  hours: "35–40" },
  { level: 4, words: 1200, hours: "75–80" },
];

// Level cards cycle through the accent fills; text on them is --on-color.
const FILLS = ["bg-lime", "bg-lilac", "bg-orange", "bg-white"] as const;

export default function CoursePage() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-4 animate-fade-up md:gap-6">
      <div>
        <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">HSK Course</h1>
        <p className="mt-1 text-[16px] text-ink-soft md:mt-3 md:text-[18px]">
          Follows the official HSK syllabus · same lesson order as the HSK Standard Course books
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
        {LEVELS.map(({ level, words, hours }, i) => {
          const summaries = getLessonSummaries(level);
          const authored = summaries.filter((s) => !s.stub).length;
          const pct = summaries.length > 0 ? (authored / summaries.length) * 100 : 0;
          return (
            <Link
              key={level}
              href={`/course/${level}`}
              className={`relative flex min-h-[190px] flex-col overflow-hidden rounded-tile p-6 text-on-color transition-colors ${FILLS[i % FILLS.length]}`}
            >
              <div className="relative z-[1] flex items-start justify-between gap-3">
                <span className="font-display text-[36px] leading-none">HSK {level}</span>
                <span className="rounded-full bg-paper px-3 py-1 text-[13px] font-bold text-ink">
                  {summaries.length > 0 ? `${summaries.length} lessons` : "Coming soon"}
                </span>
              </div>
              <div className="relative z-[1] mt-3 space-y-0.5 text-[15px] font-semibold">
                <p>{words} words · {hours} class hours</p>
                <p>{authored > 0 ? `${authored} of ${summaries.length} authored` : summaries.length > 0 ? "Outline only" : "Not available yet"}</p>
              </div>
              <div className="relative z-[1] mt-auto pt-5">
                <div className={`h-2.5 rounded-full ${FILLS[i % FILLS.length] === "bg-white" ? "bg-line" : "bg-white"}`} role="img" aria-label={`${authored} of ${summaries.length} lessons authored`}>
                  <div className="h-2.5 rounded-full bg-paper" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <Link
        href="/workbook"
        className="relative flex items-center gap-5 overflow-hidden rounded-tile bg-surface px-5 py-4 text-ink"
      >
        <span lang="zh-CN" className="flex h-14 w-14 flex-none items-center justify-center rounded-[18px] bg-ink font-hanzi text-[30px] font-bold text-on-color">练</span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[20px] leading-tight">HSK 2 Workbook</p>
          <p className="mt-0.5 text-[14px] text-ink-soft">Picture matching, fill-in-the-blank and true/false for every lesson</p>
        </div>
        <Arrow />
      </Link>

      <div className="flex flex-col items-center gap-4 overflow-hidden rounded-card bg-lime px-6 pt-6 text-on-color md:flex-row md:items-end md:px-10">
        <p className="text-center text-[15px] font-semibold md:max-w-[50%] md:self-center md:pb-6 md:text-left md:text-[17px]">
          Original lessons built on the official HSK word lists — use them on their own
          or alongside the HSK Standard Course textbooks.
        </p>
        <div className="w-full max-w-[300px] md:ml-auto"><PainterIllustration label="" /></div>
      </div>
    </div>
  );
}
