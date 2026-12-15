"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import AudioButton from "@/components/AudioButton";
import type { LessonDetail, LessonWord, StepKey, Dialogue, DialogueLine } from "@/lib/lessons";
import PracticeStep, { type LessonExtras } from "./PracticeStep";
import { PainterIllustration } from "@/components/Illustrations";
import { Notice } from "@/components/StudyScreens";
import { Arrow, Button, ButtonLink, CheckIcon, StudyShell, StudyTopBar } from "@/components/ui";
import { useLessonPinyin } from "@/lib/use-lesson-pinyin";

const STEPS: { key: StepKey; label: string; description: string }[] = [
  { key: "listen",  label: "Listen",  description: "Hear the dialogue first, text hidden." },
  { key: "read",    label: "Read",    description: "Walk through every line with pinyin + English." },
  { key: "vocab",   label: "Vocab",   description: "Lesson words. Add the whole set to your deck." },
  { key: "grammar", label: "Grammar", description: "New patterns introduced this lesson." },
  { key: "practice", label: "Practice", description: "Exercises, pronunciation, characters and culture." },
  { key: "done",    label: "Done",    description: "Wrap up and queue the next lesson." },
];

interface Props {
  level: number;
  number: number;
  detail: LessonDetail;
  initialProgress: StepKey[];
  signedIn: boolean;
  readerTextId: number | null;
  extras: LessonExtras | null;
}

export default function LessonStepper({ level, number, detail, initialProgress, signedIn, readerTextId, extras }: Props) {
  // The step lives in ?step= too, so coming back from a word or grammar page
  // (browser back or a Back button) reopens the same step.
  const searchParams = useSearchParams();
  const [activeIdx, setActiveIdx] = useState(() => Math.max(0, STEPS.findIndex((s) => s.key === searchParams.get("step"))));
  const [completed, setCompleted] = useState<Set<StepKey>>(new Set(initialProgress));
  const [words, setWords] = useState<LessonWord[]>(detail.words);
  const [saveError, setSaveError] = useState(false);
  // One pinyin switch for the whole lesson (default on for HSK 1–2, off from
  // HSK 3; remembered per level). English is a Read-step switch only.
  const [showPinyin, setShowPinyin] = useLessonPinyin(level);
  const [showEnglish, setShowEnglish] = useState(true);

  // Persist step completion to the server every time the user advances past
  // a step. Signed-out users only get the in-page stamp. If the save fails,
  // un-stamp the step so the rail never shows progress that wasn't stored.
  const markComplete = useCallback(async (step: StepKey) => {
    if (completed.has(step)) return;
    setCompleted((prev) => {
      const next = new Set(prev); next.add(step); return next;
    });
    if (!signedIn) return;
    let ok = false;
    try {
      const res = await fetch(`/api/lessons/${level}/${number}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step }),
      });
      ok = res.ok;
    } catch { /* handled below */ }
    setSaveError(!ok);
    if (!ok) {
      setCompleted((prev) => {
        const next = new Set(prev); next.delete(step); return next;
      });
    }
  }, [completed, signedIn, level, number]);

  function goTo(idx: number) {
    if (idx < 0 || idx >= STEPS.length) return;
    setActiveIdx(idx);
    const url = new URL(window.location.href);
    if (idx === 0) url.searchParams.delete("step"); else url.searchParams.set("step", STEPS[idx].key);
    window.history.replaceState(null, "", url);
  }

  function advance() {
    void markComplete(STEPS[activeIdx].key);
    goTo(Math.min(activeIdx + 1, STEPS.length - 1));
  }

  const step = STEPS[activeIdx];
  const last = activeIdx === STEPS.length - 1;

  return (
    <StudyShell>
      <StudyTopBar closeHref="/" step={activeIdx + 1} total={STEPS.length} />

      {/* Step chips: jump to any step; done steps carry a check (not colour alone). */}
      <ol className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {STEPS.map((s, i) => {
          const isActive = i === activeIdx;
          const isDone = completed.has(s.key);
          return (
            <li key={s.key} className="flex-none">
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-current={isActive ? "step" : undefined}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[14px] font-bold ${isActive ? "bg-ink text-on-color" : "bg-surface text-ink-soft"}`}
              >
                {isDone && <span className={isActive ? "" : "text-lime"}><CheckIcon size={14} /></span>}
                {s.label}
                {isDone && <span className="sr-only"> (done)</span>}
              </button>
            </li>
          );
        })}
      </ol>

      {saveError && (
        <div className="mt-3"><Notice kind="error">Couldn&apos;t save your lesson progress — check your connection or sign in again.</Notice></div>
      )}

      {/* Lesson hero */}
      <div className="relative mt-4 overflow-hidden rounded-card bg-lime text-on-color">
        <div className="relative z-[1] p-6 pb-5">
          <p className="text-[14px] font-bold">HSK {level} · Lesson {number} · {step.label}</p>
          <h1 lang="zh-CN" className="mt-2 font-hanzi text-[36px] font-bold leading-[1.15] sm:text-[44px]">{detail.lesson.title_hanzi}</h1>
          {detail.lesson.title_english && <p className="mt-1 font-display text-[20px] leading-tight">{detail.lesson.title_english}</p>}
          <p className="mt-2 text-[14px] font-semibold">{step.description}</p>
        </div>
        {activeIdx === 0 && <div className="mx-auto -mb-px w-[260px]"><PainterIllustration label="" /></div>}
      </div>

      {/* Text switches: pinyin on every step with Chinese text, English on Read. */}
      {step.key !== "done" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Chip on={showPinyin} onChange={setShowPinyin}>Pinyin</Chip>
          {step.key === "read" && <Chip on={showEnglish} onChange={setShowEnglish}>English</Chip>}
          {step.key === "read" && readerTextId && (
            <Link href={`/reader/${readerTextId}`} className="ml-auto inline-flex min-h-[44px] items-center gap-1 text-[14px] font-bold text-lilac">
              Open in Reader <Arrow size={16} />
            </Link>
          )}
        </div>
      )}

      {/* Step body */}
      <div className="mt-4">
        {step.key === "listen"  && <ListenStep detail={detail} showPinyin={showPinyin} />}
        {step.key === "read"    && <ReadStep detail={detail} showPinyin={showPinyin} showEnglish={showEnglish} />}
        {step.key === "vocab"   && <VocabStep level={level} number={number} words={words} setWords={setWords} signedIn={signedIn} showPinyin={showPinyin} />}
        {step.key === "grammar" && <GrammarStep detail={detail} showPinyin={showPinyin} />}
        {step.key === "practice" && <PracticeStep extras={extras} showPinyin={showPinyin} />}
        {step.key === "done"    && <DoneStep detail={detail} completed={completed} words={words} />}
      </div>

      {/* Previous / Continue */}
      <div className="mt-6 flex items-center gap-3 md:justify-between">
        <Button tone="quiet" onClick={() => goTo(activeIdx - 1)} disabled={activeIdx === 0} aria-label="Previous step" className="!px-5">
          <span className="rotate-180"><Arrow /></span>
        </Button>
        {!last && (
          <Button onClick={advance} className="flex-1 md:min-w-[320px] md:flex-none">Continue <Arrow /></Button>
        )}
        {last && (
          <ButtonLink href="/" className="flex-1 md:min-w-[320px] md:flex-none">Back to Learn <Arrow /></ButtonLink>
        )}
      </div>
    </StudyShell>
  );
}

// ─── Steps ───────────────────────────────────────────────────────────────────

function ListenStep({ detail, showPinyin }: { detail: LessonDetail; showPinyin: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const [playingLineId, setPlayingLineId] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Pending "next line" timer, so stopping during the gap between lines
  // doesn't resume playback.
  const gapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Flatten all lines across all dialogues in order; used by "Play full".
  const allPlayable: DialogueLine[] = detail.dialogues.flatMap((d) => d.lines).filter((l) => l.audio_path);

  // Stop playback if the user navigates away from the step.
  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
      if (el) { el.onended = null; el.pause(); }
    };
  }, []);

  function stop() {
    if (gapTimerRef.current) clearTimeout(gapTimerRef.current);
    gapTimerRef.current = null;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.pause();
    }
    setPlayingLineId(null);
  }

  function playSequence(lines: DialogueLine[]) {
    if (lines.length === 0) return;
    const el = audioRef.current;
    if (!el) return;
    let i = 0;
    const playOne = () => {
      const line = lines[i];
      setPlayingLineId(line.id);
      el.src = line.audio_path!;
      el.onended = () => {
        i++;
        if (i < lines.length) {
          // 250ms pause between lines
          gapTimerRef.current = setTimeout(playOne, 250);
        } else {
          setPlayingLineId(null);
          el.onended = null;
        }
      };
      el.play().catch(() => { setPlayingLineId(null); });
    };
    playOne();
  }

  if (detail.dialogues.length === 0) {
    return <Empty message="This lesson has no dialogues to listen to." />;
  }

  return (
    <div className="space-y-4">
      <p className="text-[15px] font-semibold text-ink-soft">
        Try to follow the dialogue by ear. The lines are masked until you reveal them.
      </p>

      {/* Hidden shared player. */}
      <audio ref={audioRef} className="hidden" />

      {allPlayable.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button tone="lime" onClick={() => playSequence(allPlayable)} disabled={playingLineId !== null}>
            <PlayIcon /> Play full dialogue
          </Button>
          {playingLineId !== null && (
            <Button tone="orange" onClick={stop}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" /></svg> Stop
            </Button>
          )}
        </div>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-2">
        {detail.dialogues.map((d) => (
          <DialogueListenCard
            key={d.id}
            dialogue={d}
            revealed={revealed}
            showPinyin={showPinyin}
            playingLineId={playingLineId}
            onPlaySituation={() => playSequence(d.lines.filter((l) => l.audio_path))}
          />
        ))}
      </div>

      <Button tone="quiet" onClick={() => setRevealed((r) => !r)} className="w-full" aria-pressed={revealed}>
        {revealed ? "Hide text" : "Reveal text"}
      </Button>

      {allPlayable.length === 0 && (
        <p className="text-center text-[14px] font-semibold text-ink-soft">
          No per-line audio yet — re-run <code className="text-lilac">npm run db:generate-audio</code> to populate it.
        </p>
      )}
    </div>
  );
}

function DialogueListenCard({
  dialogue, revealed, showPinyin, playingLineId, onPlaySituation,
}: {
  dialogue: Dialogue;
  revealed: boolean;
  showPinyin: boolean;
  playingLineId: number | null;
  onPlaySituation: () => void;
}) {
  const hasAudio = dialogue.lines.some((l) => l.audio_path);
  return (
    <div className="space-y-2 rounded-tile bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[14px] font-bold text-ink-soft">
          Situation {dialogue.position}{dialogue.title_hanzi ? <> · <span lang="zh-CN" className="font-hanzi">{dialogue.title_hanzi}</span></> : ""}
        </p>
        {hasAudio && (
          <button onClick={onPlaySituation} aria-label={`Play situation ${dialogue.position}`} className="flex h-11 w-11 items-center justify-center rounded-full bg-lilac text-on-color">
            <PlayIcon />
          </button>
        )}
      </div>
      {dialogue.lines.map((l) => {
        const isPlaying = playingLineId === l.id;
        return (
          <div key={l.id} className={`flex items-center gap-3 rounded-tile px-2 py-1 ${isPlaying ? "bg-line" : ""}`}>
            <SpeakerBadge speaker={l.speaker ?? ""} />
            {revealed ? (
              <span className="min-w-0">
                <span lang="zh-CN" className="block font-hanzi text-[19px] text-ink">{l.simplified}</span>
                {showPinyin && l.pinyin && <span className="block font-pinyin text-[15px] font-semibold text-lilac">{l.pinyin}</span>}
              </span>
            ) : (
              // Wraps like the revealed text, so long lines don't widen the page on phones.
              <span className="flex min-w-0 flex-wrap gap-1" aria-label="Hidden line">
                {Array.from(l.simplified).map((_, i) => (
                  <span key={i} className="inline-block h-4 w-4 rounded-[4px] bg-line" />
                ))}
              </span>
            )}
            {l.audio_path && <span className="ml-auto"><AudioButton src={l.audio_path} size="sm" label="Play line" /></span>}
          </div>
        );
      })}
    </div>
  );
}

function ReadStep({ detail, showPinyin, showEnglish }: { detail: LessonDetail; showPinyin: boolean; showEnglish: boolean }) {
  if (detail.dialogues.length === 0) {
    return <Empty message="No dialogues in this lesson." />;
  }
  return (
    <div className="space-y-4">
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {detail.dialogues.map((d) => (
          <div key={d.id} className="space-y-2 rounded-tile bg-surface p-4">
            <p className="mb-1 text-[14px] font-bold text-ink-soft">
              Situation {d.position}{d.title_hanzi ? <> · <span lang="zh-CN" className="font-hanzi">{d.title_hanzi}</span></> : ""}{d.title_english ? ` — ${d.title_english}` : ""}
            </p>
            {d.lines.map((l) => (
              <div key={l.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-1">
                <SpeakerBadge speaker={l.speaker ?? ""} />
                <div className="min-w-0">
                  <p lang="zh-CN" className="font-hanzi text-[19px] text-ink">{l.simplified}</p>
                  {showPinyin && l.pinyin && <p className="font-pinyin text-[15px] font-semibold text-lilac">{l.pinyin}</p>}
                  {showEnglish && l.english && <p className="text-[15px] font-medium text-ink-soft">{l.english}</p>}
                </div>
                {l.audio_path && <AudioButton src={l.audio_path} size="sm" label="Play line" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function VocabStep({
  level, number, words, setWords, signedIn, showPinyin,
}: {
  level: number; number: number; words: LessonWord[]; setWords: (w: LessonWord[]) => void; signedIn: boolean; showPinyin: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<number | null>(null);

  if (words.length === 0) {
    return <Empty message="No vocab words tagged on this lesson yet." />;
  }
  const unseen = words.filter((w) => w.state === "unseen").length;

  async function addAll() {
    if (!signedIn) return;
    setAdding(true);
    try {
      const res = await fetch(`/api/lessons/${level}/${number}/seed-words`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setAdded(data.added ?? 0);
        // Optimistically flip every "unseen" word to "new".
        setWords(words.map((w) => (w.state === "unseen" ? { ...w, state: "new" } : w)));
      }
    } finally { setAdding(false); }
  }

  return (
    <div className="space-y-4">
      <p className="text-[15px] font-semibold text-ink-soft">
        {words.length} word{words.length === 1 ? "" : "s"}{unseen > 0 ? ` · ${unseen} not yet in your deck` : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={`/flashcards?lesson=hsk${level}-${number}`} tone="quiet">Practice as flashcards</ButtonLink>
        {signedIn && (
          <Button tone="lime" onClick={addAll} disabled={adding || unseen === 0}>
            {adding ? "Adding…" : unseen === 0 ? <><CheckIcon /> All in deck</> : `Add ${unseen} to deck`}
          </Button>
        )}
      </div>

      {added !== null && (
        <Notice kind="ok">{added.toLocaleString()} card{added === 1 ? "" : "s"} added to your recognition deck.</Notice>
      )}

      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {words.map((w) => (
          <li key={w.word_id} className="flex items-center gap-3 rounded-tile bg-surface px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <Link href={`/vocab/${encodeURIComponent(w.simplified)}`} lang="zh-CN" className="font-hanzi text-[22px] font-bold text-ink">
                  {w.simplified}
                </Link>
                {showPinyin && <span className="font-pinyin text-[16px] font-semibold text-lilac">{w.pinyin}</span>}
                <StateBadge state={w.state} />
              </div>
              <p className="truncate text-[14px] font-medium text-ink-soft">{w.meanings?.slice(0, 2).join("; ")}</p>
            </div>
            {w.audio_path && <AudioButton src={w.audio_path} size="sm" label={`Play ${w.simplified}`} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function GrammarStep({ detail, showPinyin }: { detail: LessonDetail; showPinyin: boolean }) {
  if (detail.grammar.length === 0) {
    return <Empty message="No grammar points in this lesson." />;
  }
  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      {detail.grammar.map((g) => (
        <div key={g.gpId} className="rounded-tile bg-surface p-5">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p lang="zh-CN" className="font-hanzi text-[20px] font-bold text-ink">{g.title_hanzi}</p>
              <p className="font-display text-[17px] text-ink-soft">{g.title_english}</p>
            </div>
            <Link href={`/grammar/${encodeURIComponent(g.gpId)}`} className="inline-flex min-h-[44px] items-center gap-1 text-[14px] font-bold text-lilac">
              Practice <Arrow size={16} />
            </Link>
          </div>
          {g.pattern && <p className="mb-2 rounded-full bg-paper px-4 py-2 font-pinyin text-[15px] font-semibold text-lime">{g.pattern}</p>}
          <p className="text-[15px] font-medium text-ink-soft">{g.point.explanation.english}</p>
          {g.point.examples && g.point.examples.length > 0 && (
            <ul className="mt-3 space-y-2">
              {g.point.examples.slice(0, 3).map((ex, i) => (
                <li key={i} className="flex flex-col">
                  <span lang="zh-CN" className="font-hanzi text-[18px] text-ink">{ex.hanzi}</span>
                  {showPinyin && <span className="font-pinyin text-[14px] font-semibold text-lilac">{ex.pinyin}</span>}
                  {ex.english && <span className="text-[14px] text-ink-soft">{ex.english}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function DoneStep({ detail, completed, words }: { detail: LessonDetail; completed: Set<StepKey>; words: LessonWord[] }) {
  const total = STEPS.length;
  const done = STEPS.filter((s) => completed.has(s.key)).length;
  const inDeck = words.filter((w) => w.state !== "unseen").length;
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-card bg-lime p-6 text-on-color">
        <p lang="zh-CN" className="font-hanzi text-[56px] font-bold leading-none">好!</p>
        <p className="mt-2 font-display text-[26px] leading-tight">Lesson complete</p>
        <p className="mt-2 text-[15px] font-semibold">{done} of {total} steps · {inDeck} of {words.length} words in your deck</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {detail.prev && (
          <Link href={`/course/${detail.prev.level}/lesson/${detail.prev.number}`} className="block rounded-tile bg-surface p-4">
            <p className="text-[14px] font-bold text-ink-soft">Previous lesson</p>
            <p lang="zh-CN" className="font-hanzi text-[18px] text-ink">第{detail.prev.number}课 · {detail.prev.title}</p>
          </Link>
        )}
        {detail.next && (
          <Link href={`/course/${detail.next.level}/lesson/${detail.next.number}`} className="block rounded-tile bg-lilac p-4 text-on-color">
            <p className="inline-flex items-center gap-1 text-[14px] font-bold">Next lesson <Arrow size={16} /></p>
            <p lang="zh-CN" className="font-hanzi text-[18px]">第{detail.next.number}课 · {detail.next.title}</p>
          </Link>
        )}
      </div>
      <Link href="/review" className="inline-flex min-h-[44px] items-center gap-1 text-[15px] font-bold text-lilac">
        Go review your new cards <Arrow size={16} />
      </Link>
    </div>
  );
}

// ─── Atoms ───────────────────────────────────────────────────────────────────

function PlayIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>;
}

function Chip({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-bold ${on ? "bg-ink text-on-color" : "bg-surface text-ink-soft"}`}
    >
      {on && <CheckIcon size={14} />}{children}
    </button>
  );
}

function SpeakerBadge({ speaker }: { speaker: string }) {
  const palette: Record<string, string> = {
    A: "bg-lilac text-on-color",
    B: "bg-orange text-on-color",
    C: "bg-lime text-on-color",
  };
  return (
    <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${palette[speaker] ?? "bg-line text-ink"}`}>
      {speaker || "·"}
    </span>
  );
}

function StateBadge({ state }: { state: LessonWord["state"] }) {
  const palette: Record<LessonWord["state"], { cls: string; label: string }> = {
    unseen:   { cls: "bg-paper text-ink-soft", label: "not in deck" },
    new:      { cls: "bg-lilac text-on-color", label: "new" },
    learning: { cls: "bg-orange text-on-color", label: "learning" },
    review:   { cls: "bg-white text-on-color", label: "known" },
    mature:   { cls: "bg-lime text-on-color", label: "mastered" },
  };
  const p = palette[state];
  return <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${p.cls}`}>{p.label}</span>;
}

function Empty({ message }: { message: string }) {
  return <p className="rounded-tile bg-surface p-4 text-[15px] font-semibold text-ink-soft">{message}</p>;
}
