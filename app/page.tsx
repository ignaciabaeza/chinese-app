"use client";

// Learn (home): level picker, streak and daily goal, one big "Continue" card
// for the next lesson, today's due reviews, and the level's lessons as a path
// of units. Stats and account live on /me.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { getLessonSummaries } from "@/lib/content";
import type { HSKLevel, LessonSummary } from "@/lib/types";

const COURSE_LEVELS: HSKLevel[] = [1, 2, 3, 4];
/** Reviews a day that fill the goal ring. */
const DAILY_GOAL = 20;
const UNIT_SIZE = 5;
/** Lesson steps in order (lib/lessons.ts STEP_ORDER); "done" closes a lesson. */
const STEPS = ["listen", "read", "vocab", "grammar", "practice", "done"] as const;
const LEVEL_KEY = "hihanzi:learn-level";
const NUMERALS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十"];

interface Dashboard {
  recognition: { due_now: number };
  listening: { due_now: number };
  streak: number;
  reviews_today: number;
}

type NodeState = "done" | "current" | "open" | "outline";

export default function LearnPage() {
  const { user, loading } = useAuth();
  const [level, setLevel] = useState<HSKLevel>(1);
  const [progress, setProgress] = useState<Record<number, string[]>>({});
  const [dash, setDash] = useState<Dashboard | null>(null);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem(LEVEL_KEY));
    if (COURSE_LEVELS.includes(saved as HSKLevel)) setLevel(saved as HSKLevel);
  }, []);

  useEffect(() => {
    if (loading || !user) { setProgress({}); return; }
    let cancelled = false;
    fetch(`/api/lessons/${level}/progress`)
      .then((r) => (r.ok ? r.json() : { progress: {} }))
      .then((d) => { if (!cancelled) setProgress(d.progress ?? {}); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user, loading, level]);

  useEffect(() => {
    if (loading || !user) { setDash(null); return; }
    let cancelled = false;
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled) setDash(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user, loading]);

  function pickLevel(l: HSKLevel) {
    setLevel(l);
    window.localStorage.setItem(LEVEL_KEY, String(l));
  }

  const lessons = getLessonSummaries(level);
  const isDone = (n: number) => (progress[n] ?? []).includes("done");
  const current = lessons.find((l) => !l.stub && !isDone(l.number)) ?? null;
  const due = dash ? dash.recognition.due_now + dash.listening.due_now : 0;

  const units: LessonSummary[][] = [];
  for (let i = 0; i < lessons.length; i += UNIT_SIZE) units.push(lessons.slice(i, i + UNIT_SIZE));

  const stateOf = (l: LessonSummary): NodeState =>
    l.stub ? "outline" : isDone(l.number) ? "done" : l.number === current?.number ? "current" : "open";

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-up">
      <TopRow level={level} onLevel={pickLevel} dash={dash} />

      {current
        ? <ContinueCard level={level} lesson={current} steps={progress[current.number] ?? []} />
        : <LevelDone level={level} onNext={pickLevel} />}

      {user && due > 0 && (
        <Link href="/review" className="flex items-center gap-3 rounded-2xl px-4" style={{ minHeight: 52, background: "var(--wave)", color: "var(--paper-3)", boxShadow: "0 4px 0 var(--wave-deep)" }}>
          <CardsIcon />
          <span className="flex-1 text-sm" style={{ fontFamily: "Spectral, serif" }}><b>{due} word{due === 1 ? "" : "s"}</b> due for review</span>
          <span style={{ fontFamily: "Cormorant Garamond, serif", fontWeight: 600, fontSize: "1.05rem" }}>Review →</span>
        </Link>
      )}
      {!user && !loading && (
        <Link href="/auth" className="flex items-center justify-between rounded-2xl px-4" style={{ minHeight: 52, background: "var(--paper-3)", border: "1.5px dashed var(--seal-line)", color: "var(--ink)" }}>
          <span className="text-sm" style={{ fontFamily: "Spectral, serif" }}>Sign in to save your progress and streak</span>
          <span style={{ color: "var(--seal)", fontFamily: "Cormorant Garamond, serif", fontWeight: 600 }}>Sign in →</span>
        </Link>
      )}

      {units.map((unit, u) => (
        <section key={u} className="pt-2">
          <div className="flex items-baseline justify-between mb-3">
            <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontWeight: 600, fontSize: "1.2rem", color: "var(--ink)" }}>
              Unit {u + 1} · Lessons {unit[0].number}–{unit[unit.length - 1].number}
            </h2>
            <span className="text-xs" style={{ color: "var(--ink-soft)" }}>
              {unit.filter((l) => isDone(l.number)).length} of {unit.length} done
            </span>
          </div>
          <ol className="space-y-3">
            {unit.map((l, i) => (
              <li key={l.number} style={{ paddingLeft: `${[4, 30, 50, 30, 4][i % 5]}%` }}>
                <PathNode level={level} lesson={l} state={stateOf(l)} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

// ─── Pieces ──────────────────────────────────────────────────────────────────

function TopRow({ level, onLevel, dash }: { level: HSKLevel; onLevel: (l: HSKLevel) => void; dash: Dashboard | null }) {
  const done = Math.min(dash?.reviews_today ?? 0, DAILY_GOAL);
  const C = 2 * Math.PI * 18;
  return (
    <div className="flex items-center justify-between gap-3">
      <label className="relative inline-flex items-center">
        <span className="sr-only">Course level</span>
        <select
          value={level}
          onChange={(e) => onLevel(Number(e.target.value) as HSKLevel)}
          className="appearance-none rounded-full pl-4 pr-9"
          style={{ minHeight: 44, border: "1.5px solid var(--ink)", background: "var(--paper-3)", color: "var(--ink)", fontFamily: "Cormorant Garamond, serif", fontWeight: 600, fontSize: "1.05rem" }}
        >
          {COURSE_LEVELS.map((l) => <option key={l} value={l}>HSK {l}</option>)}
        </select>
        <svg className="pointer-events-none absolute right-3" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </label>
      {dash && (
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1" style={{ color: "var(--seal)", fontWeight: 600 }} aria-label={`${dash.streak} day streak`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 2 2 2.5 2C11 7 11 5 12 3z" /></svg>
            {dash.streak}
          </span>
          <span className="relative inline-block" style={{ width: 44, height: 44 }} aria-label={`Daily goal: ${done} of ${DAILY_GOAL} reviews`}>
            <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="18" fill="none" stroke="var(--paper-edge)" strokeWidth="4" />
              <circle cx="22" cy="22" r="18" fill="none" stroke="var(--wave)" strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${(done / DAILY_GOAL) * C} ${C}`} transform="rotate(-90 22 22)" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center" style={{ fontSize: 10, fontWeight: 600, color: "var(--ink)" }}>{done}/{DAILY_GOAL}</span>
          </span>
        </div>
      )}
    </div>
  );
}

function ContinueCard({ level, lesson, steps }: { level: HSKLevel; lesson: LessonSummary; steps: string[] }) {
  const done = STEPS.filter((s) => steps.includes(s)).length;
  const started = done > 0;
  return (
    <section className="rounded-3xl p-5 space-y-3" style={{ background: "var(--paper-3)", border: "1px solid var(--paper-edge)" }}>
      <div className="text-xs uppercase tracking-widest" style={{ color: "var(--ink-soft)", fontFamily: "Cormorant Garamond, serif" }}>
        HSK {level} · Lesson {lesson.number}{started ? ` · Step ${Math.min(done + 1, STEPS.length)} of ${STEPS.length}` : ""}
      </div>
      <div className="font-display" style={{ fontSize: "2rem", lineHeight: 1.2, color: "var(--ink)", fontWeight: 700 }}>{lesson.title.hanzi}</div>
      <div className="text-sm" style={{ color: "var(--ink-soft)", fontFamily: "Spectral, serif", marginTop: 2 }}>{lesson.title.english}</div>
      <div className="h-1.5 rounded-full" style={{ background: "var(--paper-edge)" }}>
        <div className="h-1.5 rounded-full" style={{ width: `${(done / STEPS.length) * 100}%`, background: "var(--seal)" }} />
      </div>
      <Link
        href={`/course/${level}/lesson/${lesson.number}`}
        className="flex items-center justify-center gap-2 rounded-2xl"
        style={{ minHeight: 54, background: "var(--seal)", color: "var(--paper-3)", fontFamily: "Cormorant Garamond, serif", fontWeight: 600, fontSize: "1.25rem", letterSpacing: "0.04em", boxShadow: "0 5px 0 var(--seal-deep)" }}
      >
        {started ? "Continue" : "Start lesson"}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </Link>
    </section>
  );
}

function LevelDone({ level, onNext }: { level: HSKLevel; onNext: (l: HSKLevel) => void }) {
  const next = COURSE_LEVELS.find((l) => l > level);
  return (
    <section className="rounded-3xl p-5 space-y-3 text-center" style={{ background: "var(--paper-3)", border: "1px solid var(--paper-edge)" }}>
      <div className="font-display" style={{ fontSize: "1.6rem", color: "var(--ink)" }}>完成了！</div>
      <p className="text-sm" style={{ color: "var(--ink-soft)" }}>You&apos;ve finished every lesson written so far for HSK {level}.</p>
      {next && (
        <button onClick={() => onNext(next)} className="w-full rounded-2xl" style={{ minHeight: 52, background: "var(--seal)", color: "var(--paper-3)", fontFamily: "Cormorant Garamond, serif", fontWeight: 600, fontSize: "1.15rem", boxShadow: "0 5px 0 var(--seal-deep)" }}>
          Go to HSK {next}
        </button>
      )}
    </section>
  );
}

function PathNode({ level, lesson, state }: { level: HSKLevel; lesson: LessonSummary; state: NodeState }) {
  const big = state === "current";
  const size = big ? 72 : 54;
  const circle: React.CSSProperties =
    state === "done" ? { background: "var(--ink)", color: "var(--paper)" }
    : state === "current" ? { background: "var(--seal)", color: "var(--paper-3)", boxShadow: "0 0 0 5px var(--paper), 0 0 0 8px var(--seal)" }
    : state === "open" ? { background: "var(--paper-3)", color: "var(--ink)", border: "2px solid var(--ink)" }
    : { background: "var(--paper-2)", color: "var(--ink-faint)", border: "2px dashed var(--paper-edge)" };
  return (
    <Link href={`/course/${level}/lesson/${lesson.number}`} className="inline-flex items-center gap-3 max-w-full" aria-label={`Lesson ${lesson.number}: ${lesson.title.english}${state === "done" ? " (done)" : state === "outline" ? " (outline only)" : ""}`}>
      <span className="shrink-0 rounded-full flex items-center justify-center font-display" style={{ width: size, height: size, fontSize: big ? 24 : 18, fontWeight: 700, ...circle }}>
        {state === "done"
          ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
          : NUMERALS[lesson.number] ?? lesson.number}
      </span>
      <span className="min-w-0">
        <span className="block font-display truncate" style={{ fontSize: "1rem", color: state === "outline" ? "var(--ink-soft)" : "var(--ink)" }}>{lesson.title.hanzi}</span>
        <span className="block text-xs" style={{ color: state === "current" ? "var(--seal)" : "var(--ink-soft)", fontWeight: state === "current" ? 600 : 400 }}>
          {state === "current" ? "Up next" : state === "outline" ? `Lesson ${lesson.number} · outline` : `Lesson ${lesson.number}`}
        </span>
      </span>
    </Link>
  );
}

function CardsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="4" y="5" width="13" height="16" rx="2" /><path d="M8 3h11a1 1 0 0 1 1 1v14" />
    </svg>
  );
}
