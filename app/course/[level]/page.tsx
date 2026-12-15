import Link from "next/link";
import { notFound } from "next/navigation";
import { getLessonSummaries } from "@/lib/content";
import type { HSKLevel } from "@/lib/types";
import { Arrow } from "@/components/ui";
import { BackLink } from "@/components/BackLink";

export default async function LevelPage({ params }: { params: Promise<{ level: string }> }) {
  const { level: levelParam } = await params;
  const levelNum = Number(levelParam);
  if (![1, 2, 3, 4, 5, 6].includes(levelNum)) notFound();
  const level = levelNum as HSKLevel;
  const summaries = getLessonSummaries(level);

  // Units of 5 lessons, like the Learn path.
  const units: (typeof summaries)[] = [];
  for (let i = 0; i < summaries.length; i += 5) units.push(summaries.slice(i, i + 5));

  return (
    <div className="mx-auto flex w-full flex-col gap-5 animate-fade-up md:gap-8">
      <div>
        <BackLink fallback="/course" className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-bold text-ink-soft">
          <span className="rotate-180"><Arrow size={16} /></span> Back
        </BackLink>
        <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">HSK {level}</h1>
        <p className="mt-1 text-[16px] text-ink-soft md:text-[18px]">{summaries.length} lessons</p>
      </div>

      {summaries.length === 0 ? (
        <div className="rounded-card bg-surface p-8 text-center">
          <p className="text-[16px] font-semibold text-ink-soft">HSK {level} content is coming soon.</p>
        </div>
      ) : (
        units.map((unit, u) => (
          <section key={u} className="flex flex-col gap-3">
            <h2 className="font-display text-[24px] leading-tight md:text-[30px]">
              Unit {u + 1} · Lessons {unit[0].number}–{unit[unit.length - 1].number}
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {unit.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/course/${level}/lesson/${s.number}`}
                    className={`flex h-full items-start gap-4 rounded-tile p-5 ${s.stub ? "border-2 border-dashed border-line" : "bg-surface"}`}
                  >
                    <span
                      className={`flex h-12 w-12 flex-none items-center justify-center rounded-full font-display text-[20px] ${s.stub ? "border-2 border-line text-ink-soft" : "bg-lilac text-on-color"}`}
                    >
                      {s.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p lang="zh-CN" className="break-words font-hanzi text-[20px] font-bold leading-snug text-ink">{s.title.hanzi}</p>
                      <p className="font-pinyin text-[14px] font-semibold text-lilac">{s.title.pinyin}</p>
                      <p className="mt-0.5 text-[15px] text-ink-soft">{s.title.english}</p>
                      <p className="mt-2 flex flex-wrap gap-x-3 text-[13px] font-semibold text-ink-soft">
                        {s.theme && <span>{s.theme}</span>}
                        <span>{s.wordCount} words</span>
                        {s.grammarCount > 0 && <span>{s.grammarCount} grammar</span>}
                      </p>
                    </div>
                    {s.stub ? (
                      <span className="flex-none rounded-full bg-surface px-3 py-1 text-[12px] font-bold text-ink-soft">outline</span>
                    ) : (
                      <span className="flex-none text-ink-soft"><Arrow /></span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
