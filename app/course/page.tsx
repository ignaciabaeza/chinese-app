import Link from "next/link";
import { getLessonSummaries } from "@/lib/content";
import type { HSKLevel } from "@/lib/types";

const LEVELS: { level: HSKLevel; words: number; hours: string }[] = [
  { level: 1, words: 150,  hours: "30–34" },
  { level: 2, words: 300,  hours: "30–36" },
  { level: 3, words: 600,  hours: "35–40" },
  { level: 4, words: 1200, hours: "75–80" },
];

export default function CoursePage() {
  return (
    <div className="space-y-6 animate-fade-up">
      <div className="text-center pt-2 pb-2">
        <h1 className="text-2xl sm:text-3xl mb-1" style={{ fontFamily: "var(--font-orelega), Rockwell, serif", color: "var(--accent-gold)", letterSpacing: "0.06em" }}>
          HSK Course
        </h1>
        <p className="text-sm" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          Follows the official HSK syllabus · same lesson order as the HSK Standard Course books
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {LEVELS.map(({ level, words, hours }) => {
          const summaries = getLessonSummaries(level);
          const authored = summaries.filter((s) => !s.stub).length;
          const pct = summaries.length > 0 ? (authored / summaries.length) * 100 : 0;
          return (
            <Link
              key={level}
              href={`/course/${level}`}
              className="block rounded-2xl p-5 transition-all"
              style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}
            >
              <div className="flex items-baseline justify-between mb-3">
                <span className="text-3xl font-bold" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
                  HSK {level}
                </span>
                <span className="badge-gold">{summaries.length > 0 ? `${summaries.length} lessons` : "Coming soon"}</span>
              </div>
              <div className="text-xs space-y-1 mb-3" style={{ color: "var(--text-muted)" }}>
                <div>{words} words · {hours} class hours</div>
                <div>{authored > 0 ? `${authored} of ${summaries.length} authored` : summaries.length > 0 ? "Outline only" : "Not available yet"}</div>
              </div>
              <div className="progress-ink">
                <div className="progress-ink-fill" style={{ width: `${pct}%` }} />
              </div>
            </Link>
          );
        })}
      </div>

      <Link
        href="/workbook"
        className="flex items-center gap-4 rounded-xl px-5 py-4 transition-all"
        style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}
      >
        <span className="font-hanzi text-3xl shrink-0" style={{ color: "var(--ink)" }}>练</span>
        <div className="flex-1">
          <div className="font-semibold" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.04em" }}>
            HSK 2 Workbook
          </div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
            Picture matching, fill-in-the-blank and true/false for every lesson
          </div>
        </div>
        <span style={{ color: "var(--text-muted)" }}>→</span>
      </Link>

      <p className="text-xs text-center" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
        Original lessons built on the official HSK word lists — use them on their own
        or alongside the HSK Standard Course textbooks.
      </p>
    </div>
  );
}
