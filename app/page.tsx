"use client";

// Learn (home). One main action: Continue, on a lime hero with the painter.
// Under it: words due for review (orange), the daily goal (desktop), the
// level's lessons in units of five (a row of circles on phones, cards on
// desktop) and, on desktop, the Practice tiles. The level is picked in the
// top bar (lib/learn-level). Stats and account live on /me.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PainterIllustration } from "@/components/Illustrations";
import { DRILLS, PracticeTile, REVIEW } from "@/components/PracticeTiles";
import { Arrow, Button, ButtonLink, CheckIcon, GoalRing } from "@/components/ui";
import { getLessonSummaries } from "@/lib/content";
import { COURSE_LEVELS, setLearnLevel, useLearnLevel } from "@/lib/learn-level";
import { DAILY_GOAL, useDashboard } from "@/lib/use-dashboard";
import type { HSKLevel, LessonSummary } from "@/lib/types";

const UNIT_SIZE = 5;
/** Lesson steps in order (lib/lessons.ts STEP_ORDER); "done" closes a lesson. */
const STEPS = ["listen", "read", "vocab", "grammar", "practice", "done"] as const;
const NUMERALS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十"];

type NodeState = "done" | "current" | "open" | "outline";

export default function LearnPage() {
  const { user, loading } = useAuth();
  const level = useLearnLevel();
  const dash = useDashboard();
  const [progress, setProgress] = useState<{ level: HSKLevel; steps: Record<number, string[]> } | null>(null);

  useEffect(() => {
    if (loading || !user) return;
    let cancelled = false;
    fetch(`/api/lessons/${level}/progress`)
      .then((r) => (r.ok ? r.json() : { progress: {} }))
      .then((d) => { if (!cancelled) setProgress({ level, steps: d.progress ?? {} }); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user, loading, level]);

  const steps = user && progress?.level === level ? progress.steps : {};
  const lessons = getLessonSummaries(level);
  const isDone = (n: number) => (steps[n] ?? []).includes("done");
  const current = lessons.find((l) => !l.stub && !isDone(l.number)) ?? null;
  const due = dash ? dash.recognition.due_now + dash.listening.due_now : 0;

  const units: LessonSummary[][] = [];
  for (let i = 0; i < lessons.length; i += UNIT_SIZE) units.push(lessons.slice(i, i + UNIT_SIZE));
  const stateOf = (l: LessonSummary): NodeState =>
    l.stub ? "outline" : isDone(l.number) ? "done" : l.number === current?.number ? "current" : "open";

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-3.5 md:gap-14">
      <div className="flex flex-col gap-3.5 md:gap-4">
        {current
          ? <ContinueHero level={level} lesson={current} steps={steps[current.number] ?? []} />
          : <LevelDone level={level} />}

        <div className="grid gap-3.5 md:grid-cols-2 md:gap-4">
          {user && due > 0 && <DueCard due={due} />}
          {dash && (
            <div className="hidden items-center gap-[22px] rounded-card bg-surface px-7 py-5 md:flex">
              <GoalRing done={dash.reviews_today} goal={DAILY_GOAL} size={104} />
              <span>
                <span className="block font-display text-[26px] leading-[1.1]">Daily goal</span>
                <span className="mt-1.5 block text-[16px] text-ink-soft">
                  {dash.reviews_today >= DAILY_GOAL
                    ? `Goal reached: ${dash.reviews_today} reviews today`
                    : `${DAILY_GOAL - dash.reviews_today} to go today`}
                </span>
              </span>
            </div>
          )}
          {!user && !loading && (
            <Link href="/auth" className="flex min-h-[60px] items-center justify-between rounded-[20px] bg-surface px-[18px] text-[16px] font-semibold hover:bg-line md:col-span-2">
              <span>Sign in to save your progress and streak</span>
              <span className="text-lilac"><Arrow /></span>
            </Link>
          )}
        </div>
      </div>

      {units.map((unit, u) => (
        <section key={u} className="flex flex-col gap-3.5 md:gap-5" aria-labelledby={`unit-${u}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id={`unit-${u}`} className="font-display text-[20px] leading-[1.1] md:text-[36px]">
              Unit {u + 1}<span className="hidden md:inline"> · Lessons {unit[0].number}–{unit[unit.length - 1].number}</span>
            </h2>
            <span className="text-[13px] text-ink-soft md:text-[16px]">
              {unit.filter((l) => isDone(l.number)).length} of {unit.length} done
            </span>
          </div>
          <PathRow level={level} unit={unit} stateOf={stateOf} />
          <ol className="hidden grid-cols-5 gap-4 md:grid">
            {unit.map((l) => (
              <li key={l.number} className="flex"><LessonCard level={level} lesson={l} state={stateOf(l)} /></li>
            ))}
          </ol>
        </section>
      ))}

      <section className="hidden flex-col gap-5 md:flex" aria-labelledby="learn-practice">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="learn-practice" className="font-display text-[36px] leading-[1.1]">Practice</h2>
          <span className="text-[16px] text-ink-soft">Review what&apos;s due first, then drill</span>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <PracticeTile tool={REVIEW} badge={due > 0 ? `${due} due` : undefined} tall />
          {DRILLS.map((t) => <PracticeTile key={t.href} tool={t} tall />)}
        </div>
      </section>
    </div>
  );
}

// ─── Pieces ──────────────────────────────────────────────────────────────────

function ContinueHero({ level, lesson, steps }: { level: HSKLevel; lesson: LessonSummary; steps: string[] }) {
  const done = STEPS.filter((s) => steps.includes(s)).length;
  const started = done > 0;
  return (
    <section className="grid items-center gap-2 overflow-hidden rounded-card bg-lime px-[18px] pb-[18px] pt-3.5 text-on-color md:grid-cols-2 md:gap-8 md:rounded-hero md:p-10">
      <div className="mx-auto w-[300px] max-w-full md:order-2 md:w-full">
        <PainterIllustration label="" />
      </div>
      <div className="flex flex-col gap-2 md:gap-4">
        <div className="text-[14px] font-bold">
          HSK {level} · Lesson {lesson.number}{started ? ` · Step ${Math.min(done + 1, STEPS.length)} of ${STEPS.length}` : ""}
        </div>
        <h1 lang="zh-CN" className="font-hanzi text-[42px] font-bold leading-[1.15] md:text-[84px]">{lesson.title.hanzi}</h1>
        <div className="font-display text-[20px] leading-[1.1] md:text-[34px]">{lesson.title.english}</div>
        <div className="h-2.5 rounded-full bg-white md:mt-2 md:max-w-[380px]" role="img" aria-label={`${done} of ${STEPS.length} steps done`}>
          <div className="h-2.5 rounded-full bg-paper" style={{ width: `${(done / STEPS.length) * 100}%` }} />
        </div>
        <div className="mt-1 md:mt-2">
          <ButtonLink href={`/course/${level}/lesson/${lesson.number}`} tone="dark" className="w-full !text-lime md:w-auto">
            {started ? "Continue" : "Start lesson"} <Arrow />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function LevelDone({ level }: { level: HSKLevel }) {
  const next = COURSE_LEVELS.find((l) => l > level);
  return (
    <section className="flex flex-col gap-3 rounded-card bg-lime p-6 text-on-color md:rounded-hero md:p-10">
      <div lang="zh-CN" className="font-hanzi text-[42px] font-bold leading-[1.15]">完成了！</div>
      <p className="font-display text-[20px]">You&apos;ve finished every lesson written so far for HSK {level}.</p>
      {next && (
        <Button tone="dark" className="w-full !text-lime md:w-auto md:self-start" onClick={() => setLearnLevel(next)}>
          Go to HSK {next} <Arrow />
        </Button>
      )}
    </section>
  );
}

function DueCard({ due }: { due: number }) {
  const words = `${due} word${due === 1 ? "" : "s"}`;
  return (
    <Link href="/review" className="flex min-h-[60px] items-center justify-between gap-4 rounded-[20px] bg-orange px-[18px] text-on-color md:rounded-card md:px-7 md:py-[26px]">
      <span className="text-[16px] font-semibold md:hidden"><b className="font-display text-[20px] font-normal">{words}</b> due for review</span>
      <span className="hidden md:block">
        <span className="block font-display text-[40px] leading-[1.1]">{words}</span>
        <span className="mt-1 block text-[17px] font-semibold">due for review</span>
      </span>
      <span className="md:hidden"><Arrow /></span>
      <span className="hidden h-14 w-14 flex-none items-center justify-center rounded-full bg-paper text-orange md:flex"><Arrow size={22} /></span>
    </Link>
  );
}

const STATE_LABEL: Record<NodeState, string> = { done: "done", current: "up next", open: "", outline: "outline only" };

function nodeLabel(lesson: LessonSummary, state: NodeState) {
  return `Lesson ${lesson.number}: ${lesson.title.english}${STATE_LABEL[state] ? ` (${STATE_LABEL[state]})` : ""}`;
}

/** Phones: the unit as a row of circles on a rail. */
function PathRow({ level, unit, stateOf }: { level: HSKLevel; unit: LessonSummary[]; stateOf: (l: LessonSummary) => NodeState }) {
  return (
    <div className="relative md:hidden">
      <span className="absolute left-[30px] right-[30px] top-[26px] h-1 bg-line" aria-hidden="true" />
      <ol className="relative flex justify-between">
        {unit.map((l) => {
          const state = stateOf(l);
          const circle =
            state === "done" ? "bg-ink text-on-color"
            : state === "current" ? "bg-lilac text-on-color"
            : state === "open" ? "bg-paper text-ink border-2 border-ink"
            : "bg-paper text-ink-faint border-2 border-dashed border-line";
          return (
            <li key={l.number} className="flex flex-col items-center gap-1.5 text-center">
              <Link href={`/course/${level}/lesson/${l.number}`} aria-label={nodeLabel(l, state)}
                className={`flex h-14 w-14 items-center justify-center rounded-full font-hanzi text-[22px] font-bold ${circle}`}>
                {state === "done" ? <CheckIcon size={22} /> : <span lang="zh-CN">{NUMERALS[l.number] ?? l.number}</span>}
              </Link>
              <span className={`text-[12px] font-semibold ${state === "current" ? "text-lilac" : "text-ink-soft"}`} aria-hidden="true">
                {state === "current" ? "Up next" : `Lesson ${l.number}`}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Desktop: one card per lesson. */
function LessonCard({ level, lesson, state }: { level: HSKLevel; lesson: LessonSummary; state: NodeState }) {
  const card =
    state === "done" ? "bg-surface text-ink"
    : state === "current" ? "bg-lilac text-on-color"
    : state === "open" ? "bg-paper text-ink border-[1.5px] border-line"
    : "bg-paper text-ink border-[1.5px] border-dashed border-line";
  const dot =
    state === "done" ? "bg-lime text-on-color"
    : state === "current" ? "bg-paper text-lilac"
    : state === "open" ? "border-2 border-ink"
    : "border-2 border-dashed border-line text-ink-faint";
  const sub = state === "current" ? "Up next" : state === "outline" ? "Outline only" : `Lesson ${lesson.number}`;
  return (
    <Link href={`/course/${level}/lesson/${lesson.number}`} aria-label={nodeLabel(lesson, state)}
      className={`flex min-h-[176px] flex-1 flex-col justify-between gap-4 rounded-tile p-5 ${card}`}>
      <span className={`flex h-10 w-10 items-center justify-center rounded-full font-hanzi text-[18px] font-bold ${dot}`}>
        {state === "done" ? <CheckIcon /> : <span lang="zh-CN">{NUMERALS[lesson.number] ?? lesson.number}</span>}
      </span>
      <span>
        {state === "outline"
          ? <span className="block font-display text-[24px] leading-[1.3]">Lesson {lesson.number}</span>
          : <span lang="zh-CN" className="block font-hanzi text-[24px] font-bold leading-[1.3]">{lesson.title.hanzi}</span>}
        <span className={`mt-1 block text-[14px] font-semibold ${state === "current" ? "" : "text-ink-soft"}`}>{sub}</span>
      </span>
    </Link>
  );
}
