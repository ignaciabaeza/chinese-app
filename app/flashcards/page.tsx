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
import { CardsIllustration } from "@/components/Illustrations";
import { Notice } from "@/components/StudyScreens";
import { Arrow, Button, CheckIcon, CrossIcon, StepProgress } from "@/components/ui";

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
    <div className="mx-auto max-w-[680px] md:max-w-none space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-[36px] leading-tight md:text-[56px]">Flashcards</h1>
        <p className="mt-1 text-[16px] font-medium text-ink-soft">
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-tile bg-lilac px-5 py-4 text-on-color">
          <p className="text-[16px] font-bold">Your deck</p>
          <div className="flex gap-4">
            <Link href={`/flashcards/decks/${deckId}`} className="inline-flex min-h-[44px] items-center text-[15px] font-bold underline underline-offset-4">
              Edit deck
            </Link>
            <Link href="/flashcards" className="inline-flex min-h-[44px] items-center gap-1 text-[15px] font-bold">
              All decks <Arrow size={16} />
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-tile bg-lilac px-5 py-4 text-on-color">
          <div>
            <p className="text-[14px] font-bold">Lesson scope</p>
            <p className="text-[16px] font-semibold">{lessonScope.param.toUpperCase()}</p>
          </div>
          <Link href="/flashcards" className="inline-flex min-h-[44px] items-center gap-1 text-[15px] font-bold">
            Use general deck instead <Arrow size={16} />
          </Link>
        </div>
      ) : (
        <>
          <YourDecks />

          <h2 className="border-t border-line pt-5 font-display text-[24px]">Or shuffle an HSK deck</h2>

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

      {error && <Notice kind="error">{error}</Notice>}

      <Button onClick={onStart} disabled={loading} className="w-full">
        {loading ? "Shuffling…" : <>Start <Arrow /></>}
      </Button>

      <p className="text-center text-[15px] font-medium text-ink-soft">
        For the words due today use{" "}
        <Link href="/review" className="inline-flex min-h-[44px] items-center gap-1 font-bold text-lilac">Review <Arrow size={16} /></Link>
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
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[16px] font-bold">{label}</span>
        {hint && <span className="text-[14px] font-medium text-ink-soft">{hint}</span>}
      </div>
      <div role="radiogroup" aria-label={label} className="grid gap-1 rounded-full bg-surface p-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
        {items.map(({ k, l }) => {
          const active = k === value;
          return (
            <button
              key={String(k)}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(k)}
              className={`min-h-[44px] whitespace-nowrap rounded-full px-2 text-[14px] font-bold ${active ? "bg-lime text-on-color" : "text-ink"}`}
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
    <div className="mx-auto max-w-[560px] md:max-w-none space-y-4 animate-fade-up">
      {/* Progress + back to setup */}
      <div className="flex items-center gap-3">
        <button onClick={onQuit} aria-label="Back to setup" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-ink text-on-color">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <StepProgress step={index + 1} total={total} />
        <span className="flex-none text-[15px] font-bold">{index + 1}/{total}</span>
      </div>

      {lessonTitle && <p className="text-[15px] font-bold text-lilac">{lessonTitle}</p>}

      {mode === "drill" && (stats.passed + stats.skipped > 0 || lastMove) && (
        <div className="flex flex-wrap items-center gap-3 text-[14px] font-bold">
          <span className="inline-flex items-center gap-1 text-lime"><CheckIcon size={16} />{stats.passed}</span>
          <span className="inline-flex items-center gap-1 text-orange"><CrossIcon size={16} />{stats.skipped}</span>
          {lastMove && <BoxMoveNote word={lastMove.word} outcome={lastMove.outcome} />}
        </div>
      )}

      {/* Card flip surface */}
      <div className="card-flip h-[440px]" onClick={onFlip}>
        <div className={`card-inner relative h-full cursor-pointer ${flipped ? "flipped" : ""}`}>
          {/* Front */}
          <div className="card-front absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-card bg-surface p-6">
            {card.hsk2_level != null && (
              <span className="absolute left-5 top-5 rounded-full bg-paper px-3 py-1.5 text-[13px] font-bold text-ink-soft">HSK {card.hsk2_level}</span>
            )}
            <div className="moon-circle">
              <MoonHanzi text={card.simplified} />
            </div>
            {showPinyinFront && (
              <p className="mt-4 font-pinyin text-[22px] font-semibold text-lilac">{card.pinyin}</p>
            )}
            {card.audio_path && (
              <div className="mt-4" onClick={(e) => e.stopPropagation()}>
                <AudioButton src={card.audio_path} size="sm" label="Play word" />
              </div>
            )}
            <p className="mt-4 text-[15px] font-semibold text-ink-soft">Tap or press space to flip</p>
          </div>

          {/* Back */}
          <div className="card-back absolute inset-0 flex flex-col overflow-y-auto rounded-card bg-surface p-6">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span lang="zh-CN" className="font-hanzi text-[40px] font-bold leading-none text-lime">{back.simplified}</span>
              <span className="font-pinyin text-[20px] font-semibold text-lilac">{back.pinyin}</span>
              {back.audio_path && (
                <span onClick={(e) => e.stopPropagation()}>
                  <AudioButton src={back.audio_path} size="sm" label="Play word" />
                </span>
              )}
            </div>

            <ol className="mb-4 space-y-1">
              {back.meanings.slice(0, 4).map((m, i) => (
                <li key={i} className={i === 0 ? "font-display text-[22px] leading-tight" : "text-[15px] font-medium text-ink-soft"}>
                  {m}
                </li>
              ))}
            </ol>

            {back.example ? (
              <div className="space-y-1 rounded-tile bg-paper p-4">
                <p className="text-[13px] font-bold text-ink-soft">Example</p>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p lang="zh-CN" className="font-hanzi text-[18px] text-ink">{back.example.simplified}</p>
                    {back.example.pinyin && (
                      <p className="font-pinyin text-[14px] font-semibold text-lilac">{back.example.pinyin}</p>
                    )}
                    {showEnglishBack && (
                      <p className="mt-0.5 text-[14px] font-medium text-ink-soft">{back.example.english}</p>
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
              <p className="text-[14px] font-medium text-ink-soft">No example sentence in DB for this word.</p>
            )}
          </div>
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Toggle on={showPinyinFront} onChange={onTogglePinyinFront}>Pinyin on front</Toggle>
        <Toggle on={showEnglishBack} onChange={onToggleEnglishBack}>English on back</Toggle>
      </div>

      {/* Action buttons */}
      {saveError && <Notice kind="error">{saveError}</Notice>}
      {mode === "drill" ? (
        <KnowButtons onMiss={() => onAnswer(false)} onKnow={() => onAnswer(true)} />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Button tone="quiet" onClick={onPrev} disabled={index === 0} aria-keyshortcuts="ArrowLeft">
            <span className="rotate-180"><Arrow /></span> Prev
          </Button>
          <Button onClick={onNext} aria-keyshortcuts="ArrowRight">Next <Arrow /></Button>
        </div>
      )}
    </div>
  );
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={onChange}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-bold ${on ? "bg-ink text-on-color" : "bg-surface text-ink-soft"}`}
    >
      {on && <CheckIcon size={14} />}{children}
    </button>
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
    <div className="mx-auto max-w-[560px] md:max-w-none space-y-4 animate-fade-up">
      <div className="overflow-hidden rounded-card bg-lime text-on-color">
        <div className="p-6">
          <p lang="zh-CN" className="font-hanzi text-[64px] font-bold leading-none">好!</p>
          <h1 className="mt-2 font-display text-[30px] leading-tight">Deck complete</h1>
          <p className="mt-1 text-[16px] font-semibold">
            {mode === "drill"
              ? `${total} card${total === 1 ? "" : "s"}${passed + skipped > 0 ? ` · ${acc}% known` : ""}`
              : `${total} card${total === 1 ? "" : "s"} reviewed.`}
          </p>
        </div>
        <div className="mx-auto -mb-px w-[220px]"><CardsIllustration label="" /></div>
      </div>
      {mode === "drill" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-tile bg-white p-5 text-on-color">
            <p className="font-display text-[34px] leading-none">{passed}</p>
            <p className="mt-2 inline-flex items-center gap-1 text-[15px] font-semibold"><CheckIcon size={16} />Know it</p>
          </div>
          <div className="rounded-tile bg-orange p-5 text-on-color">
            <p className="font-display text-[34px] leading-none">{skipped}</p>
            <p className="mt-2 inline-flex items-center gap-1 text-[15px] font-semibold"><CrossIcon size={16} />Don&apos;t know</p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Button tone="quiet" onClick={onChangeDeck}>New deck</Button>
        <Button onClick={onAgain}>Shuffle again</Button>
      </div>
    </div>
  );
}
