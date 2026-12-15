import Link from "next/link";
import { listAllGrammar } from "@/lib/grammar";

export default function GrammarPage() {
  const points = listAllGrammar();
  const byLevel = new Map<number, typeof points>();
  for (const p of points) {
    const arr = byLevel.get(p.level) ?? [];
    arr.push(p);
    byLevel.set(p.level, arr);
  }
  const levels = Array.from(byLevel.keys()).sort();

  return (
    <div className="mx-auto max-w-[1200px] space-y-8 animate-fade-up">
      <div>
        <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">Grammar</h1>
        <p className="mt-1 text-[16px] text-ink-soft md:mt-3 md:text-[18px]">
          {points.length} grammar points from the HSK syllabus
        </p>
      </div>

      {levels.length === 0 && (
        <div className="rounded-tile bg-surface p-5">
          <p className="text-[15px] font-semibold text-ink-soft">
            No grammar points authored yet. Add the <code>notes</code> array to lesson JSON files to populate this page.
          </p>
        </div>
      )}

      {levels.map((level) => {
        const pts = byLevel.get(level) ?? [];
        // Group by lesson
        const byLesson = new Map<number, { title: string; pts: typeof pts }>();
        for (const p of pts) {
          const slot = byLesson.get(p.lessonNumber) ?? { title: p.lessonTitle, pts: [] };
          slot.pts.push(p);
          byLesson.set(p.lessonNumber, slot);
        }
        const lessons = Array.from(byLesson.keys()).sort((a, b) => a - b);
        return (
          <section key={level} className="space-y-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[28px] leading-tight md:text-[34px]">HSK {level}</h2>
              <span className="text-[15px] text-ink-soft">{pts.length} points</span>
            </div>

            {lessons.map((lessonNumber) => {
              const slot = byLesson.get(lessonNumber)!;
              return (
                <div key={lessonNumber}>
                  <p className="mb-2 text-[15px] font-bold text-ink-soft">
                    Lesson {lessonNumber} · <span lang="zh-CN" className="font-hanzi text-ink">{slot.title}</span>
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {slot.pts.map((p) => (
                      <Link
                        key={p.gpId}
                        href={`/grammar/${encodeURIComponent(p.gpId)}`}
                        className="block rounded-tile bg-surface p-5 transition-colors hover:bg-line"
                      >
                        <p lang="zh-CN" className="break-words font-hanzi text-[20px] font-bold text-ink">{p.title.hanzi}</p>
                        <p className="mb-2 break-words font-display text-[16px] text-ink-soft">{p.title.english}</p>
                        {p.pattern && (
                          <p className="break-words font-pinyin text-[14px] font-semibold text-lilac">{p.pattern}</p>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
