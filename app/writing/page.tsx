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
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import HanziQuiz from "@/components/HanziQuiz";
import KnowButtons from "@/components/KnowButtons";
import DeckPicker from "@/components/DeckPicker";
import BoxStrip from "@/components/BoxStrip";
import BoxMoveNote from "@/components/BoxMoveNote";
import { submitGrade, type GradeOutcome } from "@/lib/review-client";
import { STUDY_LEVELS, type StudyLevel } from "@/lib/leitner-rules";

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

  if (loading || phase === "loading") return null;

  if (!user) {
    return (
      <div className="max-w-md mx-auto text-center pt-10 space-y-4 animate-fade-up">
        <h1 className="text-2xl" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-orelega), Rockwell, serif", letterSpacing: "0.08em" }}>
          Writing
        </h1>
        <p style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          Sign in to track stroke-order practice across sessions.
        </p>
        <Link href="/auth" className="inline-block px-4 py-2 rounded-lg text-sm" style={{ border: "1.5px solid var(--accent-gold)", color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          Sign In
        </Link>
      </div>
    );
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

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-up">
      <div className="flex items-center gap-3">
        <div className="flex-1 progress-ink">
          <div className="progress-ink-fill" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
        <span className="text-xs shrink-0" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {index + 1} / {queue.length}
        </span>
      </div>
      {lastMove && <BoxMoveNote word={lastMove.word} outcome={lastMove.outcome} />}

      <div className="text-center space-y-1">
        <div className="font-pinyin text-xl" style={{ color: "var(--text-muted)" }}>
          {current.pinyin}
        </div>
        <div className="text-base" style={{ color: "var(--text-primary)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {current.meanings.slice(0, 2).join("; ")}
        </div>
        {chars.length > 1 && !allCharsDone && (
          <div className="text-xs" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
            character {charIndex + 1} of {chars.length}
          </div>
        )}
      </div>

      {!allCharsDone ? (
        <div className="flex justify-center">
          <HanziQuiz
            char={chars[charIndex]}
            size={Math.min(320, typeof window !== "undefined" ? window.innerWidth - 64 : 320)}
            resetKey={resetKey}
            onComplete={handleCharComplete}
          />
        </div>
      ) : (
        <>
          {gradeError && (
            <div className="rounded-xl p-3" style={{ background: "var(--wave-tint)", border: "1px solid var(--wave-line)" }}>
              <p className="text-sm text-center" style={{ color: "var(--accent-rose)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{gradeError}</p>
            </div>
          )}
          <GradeButtons
            mistakes={perCharMistakes.reduce((a, b) => a + b, 0)}
            totalChars={chars.length}
            word={current.simplified}
            disabled={submitting}
            onGrade={grade}
          />
        </>
      )}
    </div>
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
  const items: { key: "all" | StudyLevel; label: string }[] = [
    { key: "all", label: "All" },
    ...STUDY_LEVELS.map((l) => ({ key: l, label: `HSK ${l}` })),
  ];
  return (
    <div className="max-w-md mx-auto space-y-6 animate-fade-up">
      <div className="text-center">
        <h1 className="text-2xl" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-orelega), Rockwell, serif", letterSpacing: "0.08em" }}>
          Writing
        </h1>
        <p className="text-xs mt-1" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          Stroke-order practice · saves your progress
        </p>
      </div>

      <DeckPicker value={deckId} onChange={onDeckChange} />

      {/* HSK level tabs (the HSK list only) */}
      {deckId == null && <div className="grid grid-cols-6 gap-1 p-1 rounded-xl" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}>
        {items.map(({ key, label }) => {
          const active = key === level;
          return (
            <button
              key={String(key)}
              onClick={() => onLevelChange(key)}
              className="py-2 rounded-lg text-xs"
              style={{
                background: active ? "var(--seal-soft)" : "transparent",
                color: active ? "var(--accent-gold)" : "var(--text-muted)",
                fontFamily: "var(--font-raleway), Verdana, sans-serif",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>}

      {error && (
        <div className="rounded-xl p-4" style={{ background: "var(--wave-tint)", border: "1px solid var(--wave-line)" }}>
          <p className="text-sm" style={{ color: "var(--accent-rose)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{error}</p>
        </div>
      )}

      {seeded > 0 && (
        <div className="rounded-xl p-4 text-sm" style={{ background: "var(--seal-tint)", border: "1px solid var(--seal-line)", color: "var(--text-primary)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          ✦ Seeded {seeded.toLocaleString()} new card{seeded === 1 ? "" : "s"} for HSK 1–5 words.
        </div>
      )}

      {stats && (
        <div className="space-y-3">
          <Stat label="Due now" value={stats.due_now} color="var(--accent-rose)" highlight={stats.due_now > 0} />
          <BoxStrip boxes={stats.boxes} newCount={stats.new_total} />
        </div>
      )}

      <button
        onClick={onStart}
        disabled={queue.length === 0}
        className="w-full py-4 rounded-xl text-sm font-semibold"
        style={{
          background: "transparent",
          border: "1.5px solid var(--accent-gold)",
          color: "var(--accent-gold)",
          fontFamily: "var(--font-raleway), Verdana, sans-serif",
          letterSpacing: "0.1em",
          filter: queue.length === 0 ? "var(--dim-filter)" : undefined,
        }}
      >
        {queue.length === 0 ? "Nothing due right now" : `Begin · ${queue.length} card${queue.length === 1 ? "" : "s"}`}
      </button>
    </div>
  );
}

function Stat({ label, value, color, highlight }: { label: string; value: number; color: string; highlight?: boolean }) {
  return (
    <div className="rounded-xl p-4" style={{ background: highlight ? "var(--wave-tint)" : "var(--bg-secondary)", border: highlight ? "1px solid var(--wave-line)" : "1px solid var(--border-subtle)" }}>
      <div className="text-3xl font-bold mb-1" style={{ color, fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{value}</div>
      <div className="text-xs" style={{ color: "var(--text-muted)" }}>{label}</div>
    </div>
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
    <div className="rounded-2xl p-5 space-y-4" style={{ background: "var(--bg-parchment)", border: "1px solid var(--accent-gold)" }}>
      <div className="text-center space-y-1">
        <div className="font-hanzi" style={{ fontSize: "3rem", color: "var(--text-parchment)", lineHeight: 1 }}>{word}</div>
        <div className="text-sm" style={{ color: "var(--ink-soft)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {mistakes === 0 ? "Perfect — no mistakes" : `${mistakes} mistake${mistakes === 1 ? "" : "s"} across ${totalChars} character${totalChars === 1 ? "" : "s"}`}
        </div>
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

function Finished({
  stats, onAgain,
}: {
  stats: SessionStats;
  onAgain: () => void;
}) {
  const total = stats.missed + stats.known;
  const acc = total > 0 ? Math.round((stats.known / total) * 100) : 0;

  return (
    <div className="max-w-md mx-auto text-center space-y-6 animate-fade-up">
      <div className="text-5xl py-3" style={{ color: acc >= 80 ? "var(--accent-gold)" : "var(--accent-rose)" }}>
        {acc >= 90 ? "✦" : acc >= 70 ? "◈" : "◉"}
      </div>
      <h2 style={{ color: "var(--accent-gold)", fontFamily: "var(--font-orelega), Rockwell, serif", fontSize: "1.4rem", letterSpacing: "0.08em" }}>
        Writing Session Complete
      </h2>
      <div className="rounded-2xl p-6 grid grid-cols-2 gap-3" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}>
        {([
          { label: "Don't know", value: stats.missed, color: "var(--accent-rose)" },
          { label: "Know it",    value: stats.known,  color: "var(--accent-gold)" },
        ] as const).map((s) => (
          <div key={s.label}>
            <div className="text-2xl font-bold" style={{ color: s.color, fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{s.value}</div>
            <div className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{s.label}</div>
          </div>
        ))}
      </div>
      <button
        onClick={onAgain}
        className="w-full py-3 rounded-xl text-sm font-semibold"
        style={{ background: "transparent", border: "1.5px solid var(--accent-gold)", color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.08em" }}
      >
        Check Queue Again
      </button>
    </div>
  );
}
