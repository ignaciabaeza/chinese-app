"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import AudioButton from "@/components/AudioButton";
import KnowButtons from "@/components/KnowButtons";
import DeckPicker from "@/components/DeckPicker";
import BoxStrip from "@/components/BoxStrip";
import BoxMoveNote from "@/components/BoxMoveNote";
import LevelTabs from "@/components/LevelTabs";
import { CardsIllustration, ListenIllustration, TeaIllustration } from "@/components/Illustrations";
import { Notice, SessionFinished, SignedOutStudy } from "@/components/StudyScreens";
import { Arrow, Button, ButtonLink, CheckIcon, CrossIcon, EmptyState, Segmented, StudyShell, StudyTopBar } from "@/components/ui";
import { boxName, type StudyLevel } from "@/lib/leitner-rules";
import { useBackFace } from "@/lib/use-back-face";
import { submitGrade, type GradeOutcome } from "@/lib/review-client";

type Mode = "recognition" | "listening";
type Level = "all" | StudyLevel;

interface ReviewCard {
  id: number;
  word_id: number | null;
  deck_card_id: number | null;
  card_type: Mode;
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

interface ReviewStats {
  due_now: number;
  new_total: number;
  boxes: number[];
  total_cards: number;
  reviewed_today: number;
}

type SessionStats = { missed: number; known: number };
const NO_STATS: SessionStats = { missed: 0, known: 0 };

export default function ReviewPage() {
  return (
    <Suspense fallback={null}>
      <ReviewInner />
    </Suspense>
  );
}

function ReviewInner() {
  const { user, loading } = useAuth();
  const searchParams = useSearchParams();

  const [phase, setPhase] = useState<"setup" | "review" | "finished" | "loading">("loading");
  const [mode, setMode] = useState<Mode>(() => (searchParams.get("type") === "listening" ? "listening" : "recognition"));
  const [level, setLevel] = useState<Level>("all");
  // ?deck=ID (from a deck's "Review" link) preselects one of the user's decks.
  const [deckId, setDeckId] = useState<number | null>(() => {
    const d = searchParams.get("deck");
    return d && /^\d+$/.test(d) ? Number(d) : null;
  });
  const [lastMove, setLastMove] = useState<{ word: string; outcome: GradeOutcome | null } | null>(null);
  const [queue, setQueue] = useState<ReviewCard[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionStats, setSessionStats] = useState<SessionStats>(NO_STATS);
  const [transitioning, setTransitioning] = useState(false);
  const [seededCount, setSeededCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [gradeError, setGradeError] = useState<string | null>(null);
  // Synchronous guard against double taps (state updates land a render later).
  const gradingRef = useRef(false);
  const startedAt = useRef<number>(0);

  // ── fetch initial queue for the current mode + level ──
  const loadQueue = useCallback(async (m: Mode = mode, lvl: Level = level, deck: number | null = deckId) => {
    setError(null);
    try {
      const qs = `type=${m}&limit=30${deck != null ? `&deck=${deck}` : lvl !== "all" ? `&level=${lvl}` : ""}`;
      const res = await fetch(`/api/review/queue?${qs}`);
      if (!res.ok) {
        if (res.status === 401) {
          setError("Sign in to track your reviews.");
        } else if (res.status === 404) {
          setError("That deck doesn't exist anymore — pick another one.");
          setQueue([]);
          setStats(null);
        } else {
          setError(`Queue failed: ${res.status}`);
        }
        setPhase("setup");
        return;
      }
      const data = await res.json();
      setQueue(data.queue);
      setStats(data.stats);
      setSeededCount(data.seeded);
      setPhase("setup");
    } catch (e) {
      setError(`Network error: ${(e as Error).message}`);
      setPhase("setup");
    }
  }, [mode, level, deckId]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setPhase("setup");
      return;
    }
    loadQueue(mode, level, deckId);
  }, [user, loading, mode, level, deckId, loadQueue]);

  // ── grading ──
  const grade = useCallback(
    async (known: boolean) => {
      if (phase !== "review" || !flipped || gradingRef.current) return;
      const card = queue[index];
      if (!card) return;
      gradingRef.current = true;
      setTransitioning(true);
      setGradeError(null);

      const elapsedMs = Date.now() - startedAt.current;
      try {
        const outcome = await submitGrade({ cardId: card.id }, known, elapsedMs);
        setLastMove({ word: card.simplified, outcome });
      } catch (e) {
        // Keep the card on screen so the user can retry.
        setGradeError((e as Error).message);
        gradingRef.current = false;
        setTransitioning(false);
        return;
      }

      setSessionStats((s) => known
        ? { ...s, known: s.known + 1 }
        : { ...s, missed: s.missed + 1 });

      // Flip back and swap in the next card in the same render: the front is
      // facing away at that moment, and the back face keeps showing the graded
      // card until the next reveal (useBackFace). Reveals stay blocked until
      // the 600ms flip-back has finished.
      setFlipped(false);
      if (index + 1 >= queue.length) {
        setPhase("finished");
        gradingRef.current = false;
        setTransitioning(false);
        return;
      }
      setIndex((i) => i + 1);
      startedAt.current = Date.now();
      setTimeout(() => {
        gradingRef.current = false;
        setTransitioning(false);
      }, 600);
    },
    [phase, flipped, queue, index],
  );

  // ── keyboard shortcuts ──
  useEffect(() => {
    if (phase !== "review") return;
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space") {
        e.preventDefault();
        if (!gradingRef.current) setFlipped(true);
        return;
      }
      // R = replay audio (listening cards). Handled via custom event so the
      // card child can own the <audio> element ref.
      if (e.key === "r" || e.key === "R") {
        window.dispatchEvent(new CustomEvent("review-replay"));
      }
      if (flipped && !transitioning) {
        if (e.key === "1") void grade(false);
        if (e.key === "2") void grade(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, flipped, transitioning, grade]);

  // ── render ──
  if (loading || phase === "loading") return (
    <StudyShell width={680}>
      <StudyTopBar closeHref="/practice" title="Review" />
      <div className="skeleton mt-6 h-[420px] rounded-card" />
    </StudyShell>
  );

  if (!user) {
    return <SignedOutStudy title="Review" text="Sign in to save your progress across sessions." width={680} illustration={<ListenIllustration label="" />} />;
  }

  if (phase === "setup") return <Setup
    mode={mode}
    onModeChange={(m) => { setMode(m); setPhase("loading"); }}
    level={level}
    onLevelChange={(l) => { setLevel(l); setPhase("loading"); }}
    deckId={deckId}
    onDeckChange={(d) => { setDeckId(d); setPhase("loading"); }}
    queue={queue}
    stats={stats}
    seeded={seededCount}
    error={error}
    onStart={() => {
      if (queue.length === 0) return;
      setPhase("review");
      setIndex(0);
      setFlipped(false);
      setSessionStats(NO_STATS);
      setLastMove(null);
      startedAt.current = Date.now();
    }}
  />;

  if (phase === "finished") return (
    <Finished
      stats={sessionStats}
      onAgain={() => { void loadQueue(mode, level, deckId); }}
    />
  );

  // phase === "review"
  const current = queue[index];
  if (!current) return null;
  return (
    <StudyShell bg="lilac" width={680}>
      <StudyTopBar onClose={() => { setPhase("loading"); void loadQueue(mode, level, deckId); }} step={index + 1} total={queue.length} onColor />
      {gradeError && <GradeErrorBanner message={gradeError} />}
      <ReviewCard
        card={current}
        flipped={flipped}
        onReveal={() => { if (!gradingRef.current) setFlipped(true); }}
        onGrade={(known) => void grade(known)}
        sessionStats={sessionStats}
        lastMove={lastMove}
      />
    </StudyShell>
  );
}

function GradeErrorBanner({ message }: { message: string }) {
  return <div className="mt-3"><Notice kind="error" onColor>{message}</Notice></div>;
}

// ─── Setup screen ────────────────────────────────────────────────────────────

function Setup({
  mode, onModeChange, level, onLevelChange, deckId, onDeckChange, queue, stats, seeded, error, onStart,
}: {
  mode: Mode;
  onModeChange: (m: Mode) => void;
  level: Level;
  onLevelChange: (l: Level) => void;
  deckId: number | null;
  onDeckChange: (d: number | null) => void;
  queue: ReviewCard[];
  stats: ReviewStats | null;
  seeded: number;
  error: string | null;
  onStart: () => void;
}) {
  const subtitle = mode === "listening"
    ? "Audio-first cards — hear, then identify"
    : "See the word, remember the meaning";
  const due = stats?.due_now ?? 0;
  return (
    <StudyShell width={680}>
      <StudyTopBar closeHref="/practice" title="Review" />
      <div className="mt-4 space-y-5">
        <div className="relative overflow-hidden rounded-card bg-orange p-6 text-on-color sm:p-8">
          <div className="relative z-[1] max-w-[60%]">
            <p className="font-display text-[56px] leading-none">{due}</p>
            <p className="mt-1 text-[17px] font-bold">{due === 1 ? "card due now" : "cards due now"}</p>
            <p className="mt-2 text-[14px] font-semibold">{subtitle}</p>
          </div>
          <div className="absolute bottom-0 right-2 w-[44%] max-w-[240px]"><CardsIllustration label="" /></div>
        </div>

        <Segmented
          label="Card type"
          value={mode}
          onChange={onModeChange}
          options={[{ value: "recognition", label: "Recognition" }, { value: "listening", label: "Listening" }]}
        />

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
          {queue.length === 0
            ? (mode === "listening" ? "No listening cards due" : "Nothing due right now")
            : <>Begin · {queue.length} card{queue.length === 1 ? "" : "s"} <Arrow /></>}
        </Button>

        {stats && stats.reviewed_today > 0 && (
          <p className="text-center text-[14px] font-semibold text-ink-soft">
            {stats.reviewed_today} reviewed today
          </p>
        )}
      </div>
    </StudyShell>
  );
}

// ─── Review card ─────────────────────────────────────────────────────────────

/** Hanzi size for the big card: one line, shrinks with the number of characters. */
function hanziSize(text: string, max = 150) {
  const chars = Math.max(1, Array.from(text).length);
  return `min(${max}px, calc((min(100vw, 680px) - 96px) * 0.86 / ${chars}))`;
}

function ReviewCard({
  card, flipped, onReveal, onGrade, sessionStats, lastMove,
}: {
  card: ReviewCard;
  flipped: boolean;
  onReveal: () => void;
  onGrade: (known: boolean) => void;
  sessionStats: SessionStats;
  lastMove: { word: string; outcome: GradeOutcome | null } | null;
}) {
  const graded = sessionStats.known + sessionStats.missed;
  const isListening = card.card_type === "listening";
  // The answer side never shows the next card while turning back.
  const back = useBackFace(card, flipped);

  // Replay shortcut (keyboard 'R'): re-fire the underlying <audio> by toggling key.
  const [replayKey, setReplayKey] = useState(0);
  useEffect(() => {
    function onReplay() { setReplayKey((k) => k + 1); }
    window.addEventListener("review-replay", onReplay as EventListener);
    return () => window.removeEventListener("review-replay", onReplay as EventListener);
  }, []);

  const tag = `${card.hsk2_level != null ? `HSK ${card.hsk2_level}` : card.hsk3_level != null ? `HSK 3.0 · ${card.hsk3_level}` : card.deck_card_id != null ? "Your word" : "Vocab"} · ${boxName(card.box)}`;

  return (
    <div className="animate-fade-up">
      <div className="mx-auto -mb-px mt-2 w-[150px] sm:w-[170px]"><ListenIllustration label="" /></div>

      <div
        className="card-flip h-[min(440px,calc(100svh-330px))] min-h-[300px]"
        onClick={onReveal}
        role="button"
        tabIndex={-1}
        aria-label={flipped ? undefined : "Show the answer"}
      >
        <div className={`card-inner relative h-full cursor-pointer ${flipped ? "flipped" : ""}`}>
          {/* Front */}
          <div className="card-front absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-card bg-paper p-6 text-ink">
            <span className="absolute left-5 top-5 rounded-full bg-surface px-3 py-1.5 text-[13px] font-bold text-ink-soft">
              {tag}{isListening && <span lang="zh-CN"> · 听</span>}
            </span>
            {isListening ? (
              card.audio_path ? (
                <AudioButton key={`${card.id}-${replayKey}`} src={card.audio_path} autoPlay size="lg" label="Replay (R)" className="!h-24 !w-24" />
              ) : (
                <span className="text-ink-soft">No audio for this word</span>
              )
            ) : (
              <span lang="zh-CN" className="whitespace-nowrap font-hanzi font-bold leading-none text-lime" style={{ fontSize: hanziSize(card.simplified) }}>
                {card.simplified}
              </span>
            )}
            <p className="mt-6 text-[15px] font-semibold text-ink-soft">
              {isListening ? "Press R to replay · tap to see the answer" : "Tap to see the answer"}
            </p>
          </div>

          {/* Back */}
          <div className="card-back absolute inset-0 flex flex-col items-center justify-center overflow-y-auto rounded-card bg-paper p-6 text-center text-ink">
            <span lang="zh-CN" className="whitespace-nowrap font-hanzi font-bold leading-none text-lime" style={{ fontSize: hanziSize(back.simplified, 130) }}>
              {back.simplified}
            </span>
            {back.traditional && back.traditional !== back.simplified && (
              <span lang="zh-CN" className="mt-1 font-hanzi text-[15px] text-ink-soft">繁 {back.traditional}</span>
            )}
            <div className="mt-3 flex items-center gap-2">
              <span className="font-pinyin text-[24px] font-semibold text-lilac">{back.pinyin}</span>
              {back.audio_path && flipped && (
                <AudioButton
                  key={`back-${back.id}`}
                  src={back.audio_path}
                  autoPlay={!isListening}  /* recognition: autoplay on flip; listening already played on front */
                  size="sm"
                  label="Play word"
                />
              )}
            </div>
            <ol className="mt-2 max-w-md space-y-1">
              {back.meanings.slice(0, 4).map((m, i) => (
                <li key={i} className={i === 0 ? "font-display text-[24px] leading-tight" : "text-[15px] font-semibold text-ink-soft"}>{m}</li>
              ))}
            </ol>
            {back.word_id != null && <Link
              href={`/vocab/${encodeURIComponent(back.simplified)}`}
              // New tab so the review session (queue position, counts) survives.
              target="_blank"
              rel="noopener"
              className="mt-4 inline-flex min-h-[44px] items-center text-[14px] font-bold text-ink-soft underline underline-offset-4"
              onClick={(e) => e.stopPropagation()}
            >
              Full detail ↗
            </Link>}
          </div>
        </div>
      </div>

      <div className="mt-4">
        {flipped ? (
          <KnowButtons onMiss={() => onGrade(false)} onKnow={() => onGrade(true)} />
        ) : (
          <Button tone="dark" onClick={onReveal} aria-keyshortcuts="Space" className="min-h-[60px] w-full">Show answer</Button>
        )}
      </div>

      {(graded > 0 || lastMove) && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {graded > 0 && (
            <span className="inline-flex items-center gap-3 rounded-full bg-paper px-4 py-2 text-[14px] font-bold text-ink">
              <span className="inline-flex items-center gap-1 text-lime"><CheckIcon size={16} />{sessionStats.known}</span>
              <span className="inline-flex items-center gap-1 text-orange"><CrossIcon size={16} />{sessionStats.missed}</span>
            </span>
          )}
          {lastMove && <span className="rounded-full bg-paper px-4 py-2"><BoxMoveNote word={lastMove.word} outcome={lastMove.outcome} /></span>}
        </div>
      )}
    </div>
  );
}

// ─── Finished ────────────────────────────────────────────────────────────────

function Finished({ stats, onAgain }: { stats: SessionStats; onAgain: () => void }) {
  return <SessionFinished known={stats.known} missed={stats.missed} onAgain={onAgain} width={680} />;
}
