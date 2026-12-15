"use client";

import { Suspense, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import AudioButton from "@/components/AudioButton";
import MoonHanzi from "@/components/MoonHanzi";
import KnowButtons from "@/components/KnowButtons";
import BoxMoveNote from "@/components/BoxMoveNote";
import { useBackFace } from "@/lib/use-back-face";
import { submitGrade, type GradeOutcome, type GradeTarget } from "@/lib/review-client";
import { STUDY_LEVELS, type StudyLevel } from "@/lib/leitner-rules";
import YourDecks from "./YourDecks";

type Level = "all" | StudyLevel;
type Size = 10 | 20 | "all";
type Mode = "drill" | "browse";

interface Sentence {
  id: number;
  simplified: string;
  pinyin: string | null;
  english: string;
  audio_path: string | null;
}

interface Flashcard {
  word_id: number | null;   // null for a custom word in a user deck
  deck_card_id: number | null;
  simplified: string;
  pinyin: string;
  meanings: string[];
  hsk2_level: number | null;
  audio_path: string | null;
  example: Sentence | null;
}

export default function FlashcardsPage() {
  return (
    <Suspense fallback={null}>
      <FlashcardsInner />
    </Suspense>
  );
}

interface LessonScope {
  param: string;        // raw param e.g. "hsk1-3"
  title: string | null; // resolved after first fetch
}

type LastMove = { word: string; outcome: GradeOutcome | null };

/** The recognition card a drill answer grades, or null if it can't be saved. */
function gradeTarget(card: Flashcard): GradeTarget | null {
  if (card.word_id != null) return { wordId: card.word_id, cardType: "recognition" };
  if (card.deck_card_id != null) return { deckCardId: card.deck_card_id, cardType: "recognition" };
  return null;
}

function FlashcardsInner() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const lessonParam = searchParams.get("lesson");
  const lessonScope: LessonScope | null = lessonParam ? { param: lessonParam, title: null } : null;
  // ?deck=ID studies one of the user's own decks (takes precedence over ?lesson=).
  const deckParam = searchParams.get("deck");

  const [phase, setPhase] = useState<"setup" | "card" | "finished">("setup");
  const [level, setLevel] = useState<Level>("all");
  const [size, setSize] = useState<Size>(10);
  const [mode, setMode] = useState<Mode>("drill");
  const [showPinyinFront, setShowPinyinFront] = useState(false);
  const [showEnglishBack, setShowEnglishBack] = useState(true);

  const [deck, setDeck] = useState<Flashcard[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [stats, setStats] = useState({ passed: 0, skipped: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState<LastMove | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Ref, not state: two taps in the same tick must both see the save in flight.
  const savingRef = useRef(false);
  const shownAt = useRef(0);

  const loadDeck = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const qs = deckParam ? `deck=${encodeURIComponent(deckParam)}&size=${size}`
        : lessonScope ? `lesson=${encodeURIComponent(lessonScope.param)}`
        : `level=${level}&size=${size}`;
      const res = await fetch(`/api/flashcards/deck?${qs}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Deck fetch failed: ${res.status}`);
        return;
      }
      const data = await res.json();
      if (!data.deck || data.deck.length === 0) {
        setError(deckParam
          ? "This deck has no words yet — add some first."
          : lessonScope
          ? "This lesson has no vocab linked yet — try a different lesson."
          : "No cards matched. Try a different level or larger size.");
        return;
      }
      setDeck(data.deck);
      if (data.scope === "user_deck" && data.userDeck) {
        setLessonTitle(data.userDeck.name);
      } else if (data.scope === "lesson" && data.lesson) {
        setLessonTitle(`HSK ${data.lesson.book.replace("hsk","")} · 第${data.lesson.number}课 ${data.lesson.title_hanzi}`);
      }
      setIndex(0);
      setFlipped(false);
      setStats({ passed: 0, skipped: 0 });
      setLastMove(null);
      setSaveError(null);
      shownAt.current = Date.now();
      setPhase("card");
    } catch (e) {
      setError((e as Error).message);
    } finally { setLoading(false); }
  }, [level, size, lessonScope, deckParam]);

  // Moving on from a flipped card flips it back and swaps the card in the same
  // render: the front is facing away then, and CardView's back face keeps the
  // old answer until the next flip (useBackFace). Taps are ignored until the
  // 600ms flip-back (globals.css) has finished.
  function settle() {
    setTransitioning(true);
    setFlipped(false);
    window.setTimeout(() => setTransitioning(false), 600);
  }

  function next(record: "passed" | "skipped" | null = null) {
    if (transitioning) return;
    if (record === "passed") setStats((s) => ({ ...s, passed: s.passed + 1 }));
    else if (record === "skipped") setStats((s) => ({ ...s, skipped: s.skipped + 1 }));

    const advance = () => {
      if (index + 1 >= deck.length) setPhase("finished");
      else setIndex((i) => i + 1);
    };
    if (flipped) settle();
    advance();
    shownAt.current = Date.now();
  }

  // A drill answer moves the word's Leitner box (signed in). The card only
  // advances once the grade is saved; on failure it stays with an error.
  async function answer(known: boolean) {
    if (transitioning || savingRef.current) return;
    const card = deck[index];
    const target = user && card ? gradeTarget(card) : null;
    if (target) {
      savingRef.current = true;
      try {
        const outcome = await submitGrade(target, known, Date.now() - shownAt.current);
        setLastMove({ word: card.simplified, outcome });
        setSaveError(null);
      } catch (e) {
        setSaveError((e as Error).message);
        return;
      } finally {
        savingRef.current = false;
      }
    }
    next(known ? "passed" : "skipped");
  }

  function prev() {
    if (transitioning || index === 0) return;
    const back = () => setIndex((i) => i - 1);
    if (flipped) settle();
    back();
  }

  // Keyboard shortcuts. An effect event always sees the current render's state:
  // a listener that captured a stale `flipped` advanced without flipping back,
  // so keys 1/2 showed the next card's answer on the still-visible back face.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.code === "Space") { e.preventDefault(); if (!transitioning) setFlipped((f) => !f); return; }
    if (mode === "drill") {
      if (e.key === "1") void answer(false);
      if (e.key === "2") void answer(true);
    } else {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft")  prev();
    }
  });
  useEffect(() => {
    if (phase !== "card") return;
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase]);

  if (phase === "setup") {
    return (
      <Setup
        level={level} onLevelChange={setLevel}
        size={size} onSizeChange={setSize}
        mode={mode} onModeChange={setMode}
        lessonScope={lessonScope}
        deckId={deckParam}
        signedIn={!!user}
        loading={loading}
        error={error}
        onStart={loadDeck}
      />
    );
  }

  if (phase === "finished") {
    return (
      <Finished
        total={deck.length}
        passed={stats.passed}
        skipped={stats.skipped}
        mode={mode}
        onAgain={() => loadDeck()}
        onChangeDeck={() => setPhase("setup")}
      />
    );
  }

  // phase === "card"
  const card = deck[index];
  if (!card) return null;
  return (
    <CardView
      card={card}
      index={index}
      total={deck.length}
      mode={mode}
      flipped={flipped}
      onFlip={() => { if (!transitioning) setFlipped((f) => !f); }}
      showPinyinFront={showPinyinFront}
      onTogglePinyinFront={() => setShowPinyinFront((v) => !v)}
      showEnglishBack={showEnglishBack}
      onToggleEnglishBack={() => setShowEnglishBack((v) => !v)}
      onPrev={prev}
      onNext={() => next(null)}
      onAnswer={(known) => void answer(known)}
      onQuit={() => setPhase("setup")}
      stats={stats}
      lessonTitle={lessonTitle}
      lastMove={lastMove}
      saveError={saveError}
    />
  );
}

// ─── Setup screen ────────────────────────────────────────────────────────────

function Setup({
  level, onLevelChange, size, onSizeChange, mode, onModeChange, lessonScope, deckId, signedIn, loading, error, onStart,
}: {
  level: Level; onLevelChange: (l: Level) => void;
  size: Size; onSizeChange: (s: Size) => void;
  mode: Mode; onModeChange: (m: Mode) => void;
  lessonScope: LessonScope | null;
  deckId: string | null;
  signedIn: boolean;
  loading: boolean; error: string | null;
  onStart: () => void;
}) {
  return (
    <div className="max-w-md mx-auto space-y-6 animate-fade-up">
      <div className="text-center">
        <h1 className="text-2xl" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-orelega), Rockwell, serif", letterSpacing: "0.08em" }}>
          Flashcards
        </h1>
        <p className="text-xs mt-1" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {deckId
            ? "Practising your own deck, shuffled."
            : lessonScope
            ? "Practising the vocab from this lesson, shuffled."
            : "A shuffled deck. Pick a level, a size, and a mode."}
          {" "}
          {signedIn ? "Drill answers update your word progress." : "Sign in to save your answers."}
        </p>
      </div>

      {deckId ? (
        <div className="rounded-xl p-3 flex items-center justify-between"
             style={{ background: "var(--seal-tint)", border: "1px solid var(--seal-line)" }}>
          <div className="text-xs uppercase tracking-widest" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
            Your deck
          </div>
          <div className="flex gap-4">
            <Link href={`/flashcards/decks/${deckId}`} className="text-xs"
                  style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
              Edit deck
            </Link>
            <Link href="/flashcards" className="text-xs"
                  style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
              All decks →
            </Link>
          </div>
        </div>
      ) : null}

      {deckId && (
        <Picker label="Deck size"
          items={[{ k: 10, l: "10" }, { k: 20, l: "20" }, { k: "all", l: "All" }]}
          value={size} onChange={(v) => onSizeChange(v as Size)} />
      )}

      {deckId ? null : lessonScope ? (
        <div className="rounded-xl p-3 flex items-center justify-between"
             style={{ background: "var(--seal-tint)", border: "1px solid var(--seal-line)" }}>
          <div>
            <div className="text-xs uppercase tracking-widest" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
              Lesson scope
            </div>
            <div className="text-sm" style={{ color: "var(--ink)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
              {lessonScope.param.toUpperCase()}
            </div>
          </div>
          <Link href="/flashcards" className="text-xs"
                style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
            Use general deck instead →
          </Link>
        </div>
      ) : (
        <>
          <YourDecks />

          <div className="pt-2 text-xs uppercase tracking-widest" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif", borderTop: "1px solid var(--border-subtle)" }}>
            Or shuffle an HSK deck
          </div>

          <Picker label="HSK level"
            items={[{ k: "all", l: "All" }, ...STUDY_LEVELS.map((n) => ({ k: n, l: `HSK ${n}` }))]}
            value={level} onChange={(v) => onLevelChange(v as Level)} />

          <Picker label="Deck size"
            items={[{ k: 10, l: "10" }, { k: 20, l: "20" }, { k: "all", l: "All" }]}
            value={size} onChange={(v) => onSizeChange(v as Size)} />
        </>
      )}

      <Picker label="Mode"
        items={[
          { k: "drill",  l: "Drill",  hint: "Know it / Don't know updates the word's progress" },
          { k: "browse", l: "Browse", hint: "Prev / Next, no scoring" },
        ]}
        value={mode} onChange={(v) => onModeChange(v as Mode)} />

      {error && (
        <div className="rounded-xl p-4" style={{ background: "var(--wave-tint)", border: "1px solid var(--wave-line)" }}>
          <p className="text-sm" style={{ color: "var(--accent-rose)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{error}</p>
        </div>
      )}

      <button
        onClick={onStart}
        disabled={loading}
        className="w-full py-4 rounded-xl text-sm font-semibold"
        style={{
          background: "var(--accent-gold)", color: "var(--accent-crane-white)",
          border: "1.5px solid var(--accent-gold)",
          fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.1em",
        }}
      >
        {loading ? "Shuffling…" : "Start"}
      </button>

      <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>
        For the words due today use <Link href="/review" style={{ color: "var(--accent-gold)" }}>Review →</Link>
      </p>
    </div>
  );
}

function Picker<T extends string | number>({
  label, items, value, onChange,
}: {
  label: string;
  items: { k: T; l: string; hint?: string }[];
  value: T;
  onChange: (k: T) => void;
}) {
  const hint = items.find((i) => i.k === value)?.hint;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-widest" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {label}
        </span>
        {hint && <span className="text-xs" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{hint}</span>}
      </div>
      <div className={`grid gap-1 p-1 rounded-xl`} style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)", gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
        {items.map(({ k, l }) => {
          const active = k === value;
          return (
            <button
              key={String(k)}
              onClick={() => onChange(k)}
              className="py-2 rounded-lg text-xs"
              style={{
                background: active ? "var(--accent-gold)" : "transparent",
                color: active ? "var(--accent-crane-white)" : "var(--text-muted)",
                fontFamily: "var(--font-raleway), Verdana, sans-serif",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              {l}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Card view ───────────────────────────────────────────────────────────────

function CardView({
  card, index, total, mode, flipped, onFlip,
  showPinyinFront, onTogglePinyinFront, showEnglishBack, onToggleEnglishBack,
  onPrev, onNext, onAnswer, onQuit, stats, lessonTitle, lastMove, saveError,
}: {
  card: Flashcard;
  index: number;
  total: number;
  mode: Mode;
  flipped: boolean;
  onFlip: () => void;
  showPinyinFront: boolean;
  onTogglePinyinFront: () => void;
  showEnglishBack: boolean;
  onToggleEnglishBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  onAnswer: (known: boolean) => void;
  onQuit: () => void;
  stats: { passed: number; skipped: number };
  lessonTitle: string | null;
  lastMove: LastMove | null;
  saveError: string | null;
}) {
  // The answer side never shows the next card while turning back.
  const back = useBackFace(card, flipped);

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-up">
      {lessonTitle && (
        <p className="text-xs text-center" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.05em" }}>
          {lessonTitle}
        </p>
      )}

      {/* Progress + quit */}
      <div className="flex items-center gap-3">
        <button
          onClick={onQuit}
          className="text-xs"
          style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}
        >
          ← Setup
        </button>
        <div className="flex-1 progress-ink">
          <div className="progress-ink-fill" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
        <span className="text-xs shrink-0" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {index + 1} / {total}
        </span>
      </div>

      {mode === "drill" && (
        <div className="flex justify-center gap-5 text-xs" style={{ fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          <span style={{ color: "var(--accent-gold)" }}>✓ {stats.passed}</span>
          <span style={{ color: "var(--accent-rose)" }}>↺ {stats.skipped}</span>
        </div>
      )}
      {mode === "drill" && lastMove && <BoxMoveNote word={lastMove.word} outcome={lastMove.outcome} />}

      {/* Card flip surface */}
      <div className="card-flip" style={{ height: "440px" }} onClick={onFlip}>
        <div className={`card-inner relative h-full cursor-pointer ${flipped ? "flipped" : ""}`}>
          {/* Front */}
          <div
            className="card-front absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-6 overflow-hidden"
            style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}
          >
            {card.hsk2_level != null && (
              <div className="badge-gold mb-4">HSK {card.hsk2_level}</div>
            )}
            <div className="moon-circle">
              <MoonHanzi text={card.simplified} />
            </div>
            {showPinyinFront && (
              <div className="text-xl mt-4 font-pinyin" style={{ color: "var(--text-muted)" }}>
                {card.pinyin}
              </div>
            )}
            {card.audio_path && (
              <div className="mt-4" onClick={(e) => e.stopPropagation()}>
                <AudioButton src={card.audio_path} size="sm" label="Play word" />
              </div>
            )}
            <p className="text-xs mt-4" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
              tap or press space to flip
            </p>
          </div>

          {/* Back */}
          <div
            className="card-back absolute inset-0 rounded-2xl flex flex-col p-5 overflow-y-auto"
            style={{ background: "var(--bg-parchment)", border: "1px solid var(--accent-gold)" }}
          >
            <div className="flex items-baseline gap-2 mb-2 flex-wrap">
              <span className="font-hanzi text-2xl" style={{ color: "var(--text-parchment)" }}>{back.simplified}</span>
              <span className="font-pinyin text-base" style={{ color: "var(--ink-soft)" }}>{back.pinyin}</span>
              {back.audio_path && (
                <span onClick={(e) => e.stopPropagation()}>
                  <AudioButton src={back.audio_path} size="sm" label="Play word" />
                </span>
              )}
            </div>

            <ol className="space-y-0.5 text-sm mb-3" style={{ fontFamily: "var(--font-raleway), Verdana, sans-serif", color: "var(--text-parchment)" }}>
              {back.meanings.slice(0, 4).map((m, i) => (
                <li key={i}>
                  <span style={{ color: "var(--ink-soft)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{i + 1}.</span> {m}
                </li>
              ))}
            </ol>

            {back.example ? (
              <div
                className="rounded-lg p-3 space-y-1"
                style={{ background: "var(--paper-3)", border: "1px solid var(--border-subtle)" }}
              >
                <div className="text-[10px] uppercase tracking-widest" style={{ color: "var(--ink-soft)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
                  Example
                </div>
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-hanzi text-base" style={{ color: "var(--text-parchment)" }}>
                      {back.example.simplified}
                    </div>
                    {back.example.pinyin && (
                      <div className="text-xs font-pinyin" style={{ color: "var(--ink-soft)" }}>
                        {back.example.pinyin}
                      </div>
                    )}
                    {showEnglishBack && (
                      <div className="text-xs mt-0.5" style={{ color: "var(--ink-soft)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
                        {back.example.english}
                      </div>
                    )}
                  </div>
                  {back.example.audio_path && (
                    <span onClick={(e) => e.stopPropagation()}>
                      <AudioButton src={back.example.audio_path} size="sm" label="Play sentence" />
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs" style={{ color: "var(--ink-soft)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
                No example sentence in DB for this word.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Toggles */}
      <div className="flex items-center justify-center gap-4 text-xs" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={showPinyinFront} onChange={onTogglePinyinFront} />
          Pinyin on front
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={showEnglishBack} onChange={onToggleEnglishBack} />
          English on back
        </label>
      </div>

      {/* Action buttons */}
      {saveError && (
        <div className="rounded-xl p-3" style={{ background: "var(--wave-tint)", border: "1px solid var(--wave-line)" }}>
          <p className="text-sm text-center" style={{ color: "var(--accent-rose)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{saveError}</p>
        </div>
      )}
      {mode === "drill" ? (
        <KnowButtons onMiss={() => onAnswer(false)} onKnow={() => onAnswer(true)} />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onPrev}
            disabled={index === 0}
            className="py-3 rounded-xl text-sm"
            style={{
              background: "transparent",
              border: "1.5px solid var(--border-subtle)",
              color: "var(--text-muted)",
              fontFamily: "var(--font-raleway), Verdana, sans-serif",
              letterSpacing: "0.06em",
              filter: index === 0 ? "var(--dim-filter)" : undefined,
            }}
          >
            ← Prev
          </button>
          <button
            onClick={onNext}
            className="py-3 rounded-xl text-sm"
            style={{ background: "transparent", border: "1.5px solid var(--accent-gold)", color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.06em" }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Finished ────────────────────────────────────────────────────────────────

function Finished({
  total, passed, skipped, mode, onAgain, onChangeDeck,
}: {
  total: number; passed: number; skipped: number; mode: Mode;
  onAgain: () => void; onChangeDeck: () => void;
}) {
  const acc = passed + skipped > 0 ? Math.round((passed / (passed + skipped)) * 100) : 0;
  return (
    <div className="max-w-md mx-auto text-center space-y-5 animate-fade-up">
      <div className="text-5xl py-3" style={{ color: "var(--accent-gold)" }}>✦</div>
      <h2 style={{ color: "var(--accent-gold)", fontFamily: "var(--font-orelega), Rockwell, serif", fontSize: "1.4rem", letterSpacing: "0.08em" }}>
        Deck Complete
      </h2>
      {mode === "drill" ? (
        <div className="rounded-2xl p-6 grid grid-cols-3 gap-3" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}>
          <Stat label="Total"   value={total}   color="var(--ink)" />
          <Stat label="Know it"    value={passed}  color="var(--accent-gold)" />
          <Stat label="Don't know" value={skipped} color="var(--accent-rose)" />
          {passed + skipped > 0 && (
            <div className="col-span-3 text-sm" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
              {acc}% known
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {total} card{total === 1 ? "" : "s"} reviewed.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={onChangeDeck}
          className="py-3 rounded-xl text-sm"
          style={{ background: "transparent", border: "1.5px solid var(--border-subtle)", color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.06em" }}
        >
          New deck
        </button>
        <button
          onClick={onAgain}
          className="py-3 rounded-xl text-sm"
          style={{ background: "var(--accent-gold)", color: "var(--accent-crane-white)", border: "1.5px solid var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.06em" }}
        >
          Shuffle again
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="text-2xl font-bold" style={{ color, fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{value}</div>
      <div className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{label}</div>
    </div>
  );
}
