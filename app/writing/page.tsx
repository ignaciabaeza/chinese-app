"use client";

/**
 * /writing — stroke-order practice queue.
 *
 * Mirrors /review but uses `writing` card type. Each card asks the user to
 * draw every character of the word in turn via HanziWriter's quiz mode.
 * Per-character mistake counts suggest a grade — 0–2 mistakes "Know it",
 * ≥3 "Don't know" — which the user confirms or overrides.
 */

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import HanziQuiz from "@/components/HanziQuiz";
import AudioButton from "@/components/AudioButton";
import KnowButtons from "@/components/KnowButtons";
import DeckPicker from "@/components/DeckPicker";
import BoxStrip from "@/components/BoxStrip";
import BoxMoveNote from "@/components/BoxMoveNote";
import { submitGrade, type GradeOutcome } from "@/lib/review-client";
import { type StudyLevel } from "@/lib/leitner-rules";
import LevelTabs from "@/components/LevelTabs";
import { BrushIllustration, TeaIllustration } from "@/components/Illustrations";
import { Notice, SessionFinished, SignedOutStudy } from "@/components/StudyScreens";
import { Arrow, Button, ButtonLink, CheckIcon, CrossIcon, EmptyState, StudyShell, StudyTopBar } from "@/components/ui";

interface WritingCard {
  id: number;
  word_id: number | null;
  deck_card_id: number | null;
  card_type: string;
  due: string;
  box: number;
  simplified: string;
  traditional: string | null;
  pinyin: string;
  meanings: string[];
  hsk2_level: number | null;
  hsk3_level: number | null;
  audio_path: string | null;
}

type SessionStats = { missed: number; known: number };
const NO_STATS: SessionStats = { missed: 0, known: 0 };

interface ReviewStats {
  due_now: number;
  new_total: number;
  boxes: number[];
  total_cards: number;
  reviewed_today: number;
}

export default function WritingPage() {
  return (
    <Suspense fallback={null}>
      <WritingInner />
    </Suspense>
  );
}

function WritingInner() {
  const { user, loading } = useAuth();
  const searchParams = useSearchParams();

  const [phase, setPhase] = useState<"setup" | "review" | "finished" | "loading">("loading");
  const [level, setLevel] = useState<"all" | StudyLevel>("all");
  const [deckId, setDeckId] = useState<number | null>(() => {
    const d = searchParams.get("deck");
    return d && /^\d+$/.test(d) ? Number(d) : null;
  });
  const [lastMove, setLastMove] = useState<{ word: string; outcome: GradeOutcome | null } | null>(null);
  const [queue, setQueue] = useState<WritingCard[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [seeded, setSeeded] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [perCharMistakes, setPerCharMistakes] = useState<number[]>([]);
  const [resetKey, setResetKey] = useState(0);
  const [sessionStats, setSessionStats] = useState<SessionStats>(NO_STATS);
  const [submitting, setSubmitting] = useState(false);
  // State updates are async, so two taps in the same tick both see
  // submitting=false; the ref is the real guard.
  const submittingRef = useRef(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const startedAt = useRef<number>(0);

  const loadQueue = useCallback(async (lvl: "all" | StudyLevel = level, deck: number | null = deckId) => {
    setError(null);
    try {
      const qs = `type=writing&limit=20${deck != null ? `&deck=${deck}` : lvl !== "all" ? `&level=${lvl}` : ""}`;
      const res = await fetch(`/api/review/queue?${qs}`);
      if (!res.ok) {
        if (res.status === 401) setError("Sign in to track your writing reviews.");
        else if (res.status === 404) { setError("That deck doesn't exist anymore — pick another one."); setQueue([]); setStats(null); }
        else setError(`Queue failed: ${res.status}`);
        setPhase("setup");
        return;
      }
      const data = await res.json();
      setQueue(data.queue);
      setStats(data.stats);
      setSeeded(data.seeded);
      setPhase("setup");
    } catch (e) {
      setError(`Network error: ${(e as Error).message}`);
      setPhase("setup");
    }
  }, [level, deckId]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setPhase("setup");
      return;
    }
    loadQueue(level, deckId);
  }, [user, loading, level, deckId, loadQueue]);

  const current = queue[index];
  const chars = current ? Array.from(current.simplified).filter((c) => /\p{Script=Han}/u.test(c)) : [];
  const isLastChar = chars.length > 0 && charIndex >= chars.length - 1;
  const allCharsDone = chars.length > 0 && charIndex >= chars.length;

  const handleCharComplete = useCallback(
    ({ totalMistakes }: { totalMistakes: number }) => {
      setPerCharMistakes((prev) => [...prev, totalMistakes]);
      // small delay so the user sees the completed stroke
      setTimeout(() => {
        if (isLastChar) {
          setCharIndex((i) => i + 1); // moves to "all chars done" → grade buttons
        } else {
          setCharIndex((i) => i + 1);
          setResetKey((k) => k + 1);
        }
      }, 350);
    },
    [isLastChar],
  );

  const grade = useCallback(
    async (known: boolean) => {
      // Ignore double taps while the previous grade is in flight.
      if (!current || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setGradeError(null);
      const elapsedMs = Date.now() - startedAt.current;
      try {
        const outcome = await submitGrade({ cardId: current.id }, known, elapsedMs);
        setLastMove({ word: current.simplified, outcome });
      } catch (e) {
        setGradeError((e as Error).message);
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }
      setSessionStats((s) => known
        ? { ...s, known: s.known + 1 }
        : { ...s, missed: s.missed + 1 });
      submittingRef.current = false;
      setSubmitting(false);
      if (index + 1 >= queue.length) {
        setPhase("finished");
      } else {
        setIndex((i) => i + 1);
        setCharIndex(0);
        setPerCharMistakes([]);
        setResetKey((k) => k + 1);
        startedAt.current = Date.now();
      }
    },
    [current, index, queue.length],
  );

  // Keys 1 / 2 = Don't know / Know it once every character is drawn.
  useEffect(() => {
    if (phase !== "review" || !allCharsDone) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "1") void grade(false);
      if (e.key === "2") void grade(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, allCharsDone, grade]);

  if (loading || phase === "loading") return (
    <StudyShell>
      <StudyTopBar closeHref="/practice" title="Writing" />
      <div className="skeleton mt-6 h-[420px] rounded-card" />
    </StudyShell>
  );

  if (!user) {
    return <SignedOutStudy title="Writing" text="Sign in to track stroke-order practice across sessions." illustration={<BrushIllustration label="" />} />;
  }

  if (phase === "setup") return (
    <Setup
      level={level}
      onLevelChange={(l) => { setLevel(l); setPhase("loading"); }}
      deckId={deckId}
      onDeckChange={(d) => { setDeckId(d); setPhase("loading"); }}
      queue={queue}
      stats={stats}
      seeded={seeded}
      error={error}
      onStart={() => {
        if (queue.length === 0) return;
        setPhase("review");
        setIndex(0);
        setCharIndex(0);
        setPerCharMistakes([]);
        setSessionStats(NO_STATS);
        setLastMove(null);
        startedAt.current = Date.now();
      }}
    />
  );

  if (phase === "finished") return <Finished stats={sessionStats} onAgain={() => { void loadQueue(level, deckId); }} />;

  // phase === "review"
  if (!current) return null;

  const quizSize = typeof window !== "undefined" ? Math.min(528, window.innerWidth - 32) : 358;
  return (
    <StudyShell>
      <StudyTopBar onClose={() => { setPhase("loading"); void loadQueue(level, deckId); }} step={index + 1} total={queue.length} fill="bg-lilac" />
      <div className="mt-4 animate-fade-up">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0">
            <span className="font-pinyin text-[28px] font-semibold text-lilac">{current.pinyin}</span>{" "}
            <span className="font-display text-[22px] text-ink">{current.meanings[0]}</span>
          </p>
          {current.audio_path && <AudioButton key={current.id} src={current.audio_path} label="Play word" />}
        </div>
        {current.meanings.length > 1 && (
          <p className="mt-1 text-[14px] font-semibold text-ink-soft">{current.meanings.slice(1, 3).join("; ")}</p>
        )}
        {chars.length > 1 && !allCharsDone && (
          <p className="mt-1 text-[14px] font-bold text-ink-soft">Character {charIndex + 1} of {chars.length}</p>
        )}
        {lastMove && <div className="mt-2"><BoxMoveNote word={lastMove.word} outcome={lastMove.outcome} /></div>}

        <div className="mt-4">
          {!allCharsDone ? (
            <div className="flex justify-center">
              <HanziQuiz
                char={chars[charIndex]}
                size={quizSize}
                resetKey={resetKey}
                onComplete={handleCharComplete}
              />
            </div>
          ) : (
            <div className="space-y-3">
              {gradeError && <Notice kind="error">{gradeError}</Notice>}
              <GradeButtons
                mistakes={perCharMistakes.reduce((a, b) => a + b, 0)}
                totalChars={chars.length}
                word={current.simplified}
                disabled={submitting}
                onGrade={grade}
              />
            </div>
          )}
        </div>
      </div>
    </StudyShell>
  );
}

// ─── Setup screen ────────────────────────────────────────────────────────────

function Setup({
  level, onLevelChange, deckId, onDeckChange, queue, stats, seeded, error, onStart,
}: {
  level: "all" | StudyLevel;
  onLevelChange: (l: "all" | StudyLevel) => void;
  deckId: number | null;
  onDeckChange: (d: number | null) => void;
  queue: WritingCard[];
  stats: ReviewStats | null;
  seeded: number;
  error: string | null;
  onStart: () => void;
}) {
  const due = stats?.due_now ?? 0;
  return (
    <StudyShell>
      <StudyTopBar closeHref="/practice" title="Writing" />
      <div className="mt-4 space-y-5">
        <div className="relative overflow-hidden rounded-card bg-lilac p-6 text-on-color sm:p-8">
          <div className="relative z-[1] max-w-[58%]">
            <p className="font-display text-[56px] leading-none">{due}</p>
            <p className="mt-1 text-[17px] font-bold">{due === 1 ? "card due now" : "cards due now"}</p>
            <p className="mt-2 text-[14px] font-semibold">Stroke-order practice · saves your progress</p>
          </div>
          <div className="absolute bottom-0 right-2 w-[44%] max-w-[220px]"><BrushIllustration label="" /></div>
        </div>

        <DeckPicker value={deckId} onChange={onDeckChange} />

        {/* HSK level tabs (the HSK list only) */}
        {deckId == null && <LevelTabs value={level} onChange={onLevelChange} />}

        {error && <Notice kind="error">{error}</Notice>}

        {seeded > 0 && (
          <Notice kind="ok">Added {seeded.toLocaleString()} new card{seeded === 1 ? "" : "s"} for HSK 1–5 words.</Notice>
        )}

        {!error && stats && queue.length === 0 && (
          <EmptyState
            title="All caught up"
            text="No cards due. Your next review will show up here."
            picture={<TeaIllustration label="" />}
            action={<ButtonLink href="/flashcards" tone="dark" className="!min-h-[48px]">Practice anyway</ButtonLink>}
          />
        )}

        {stats && <BoxStrip boxes={stats.boxes} newCount={stats.new_total} />}

        <Button onClick={onStart} disabled={queue.length === 0} className="w-full">
          {queue.length === 0 ? "Nothing due right now" : <>Begin · {queue.length} card{queue.length === 1 ? "" : "s"} <Arrow /></>}
        </Button>
      </div>
    </StudyShell>
  );
}

// ─── Grade buttons ───────────────────────────────────────────────────────────

function GradeButtons({
  mistakes, totalChars, word, disabled, onGrade,
}: {
  mistakes: number;
  totalChars: number;
  word: string;
  disabled: boolean;
  onGrade: (known: boolean) => void;
}) {
  const suggested = mistakes <= 2 ? "know" : "miss";

  return (
    <div className="space-y-4 rounded-card bg-surface p-5">
      <div className="space-y-2 text-center">
        <div lang="zh-CN" className="font-hanzi text-[56px] font-bold leading-none text-ink">{word}</div>
        <p className="inline-flex items-center gap-2 text-[15px] font-semibold text-ink-soft">
          <span className={mistakes <= 2 ? "text-lime" : "text-orange"}>{mistakes <= 2 ? <CheckIcon /> : <CrossIcon />}</span>
          {mistakes === 0 ? "Perfect — no mistakes" : `${mistakes} mistake${mistakes === 1 ? "" : "s"} across ${totalChars} character${totalChars === 1 ? "" : "s"}`}
        </p>
      </div>
      <KnowButtons
        onMiss={() => onGrade(false)}
        onKnow={() => onGrade(true)}
        disabled={disabled}
        suggested={suggested}
      />
    </div>
  );
}

// ─── Finished ────────────────────────────────────────────────────────────────

function Finished({ stats, onAgain }: { stats: SessionStats; onAgain: () => void }) {
  return <SessionFinished known={stats.known} missed={stats.missed} onAgain={onAgain} />;
}
