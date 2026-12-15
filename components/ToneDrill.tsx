"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import BoxMoveNote from "@/components/BoxMoveNote";
import { formatTonePattern } from "@/lib/pinyin";
import { submitGrade, type GradeOutcome } from "@/lib/review-client";
import type { LevelChoice } from "@/components/LevelTabs";
import ListenStage from "@/components/ListenStage";
import { ListenIllustration } from "@/components/Illustrations";
import { Arrow, Button, CheckIcon, CrossIcon, ErrorState } from "@/components/ui";

interface Drill {
  word_id: number;
  simplified: string;
  pinyin: string;
  english: string;
  audio_path: string;
  answerIndex: number;
  options: number[][];
}

/**
 * Hear a word, pick its tone pattern. Signed in, the answer grades the word's
 * listening card (right = "Know it", wrong = "Don't know"), like /review.
 */
export default function ToneDrill({ deckId = null, level = "all" }: { deckId?: number | null; level?: LevelChoice }) {
  const { user } = useAuth();
  const [drill, setDrill] = useState<Drill | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [lastMove, setLastMove] = useState<{ word: string; outcome: GradeOutcome | null } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadNext = useCallback(async (excludeId?: number) => {
    setError(null);
    setLoading(true);
    setPicked(null);
    setSaveError(null);
    try {
      const params = new URLSearchParams();
      if (excludeId) params.set("exclude", String(excludeId));
      if (deckId != null) params.set("deck", String(deckId));
      else if (level !== "all") params.set("level", String(level));
      const res = await fetch(`/api/listening/tones/next?${params}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Fetch failed: ${res.status}`);
        return;
      }
      const data: Drill = await res.json();
      setDrill(data);
      setTimeout(() => audioRef.current?.play().catch(() => {}), 50);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [deckId, level]);

  useEffect(() => { loadNext(); }, [loadNext]);

  function replay() {
    const el = audioRef.current;
    if (!el) return;
    try { el.currentTime = 0; } catch {}
    el.play().catch(() => {});
  }

  function pick(i: number) {
    if (picked !== null || !drill) return;
    setPicked(i);
    setScore((s) => ({ correct: s.correct + (i === drill.answerIndex ? 1 : 0), total: s.total + 1 }));
    if (user) void save(drill, i === drill.answerIndex);
  }

  async function save(d: Drill, known: boolean) {
    setSaveError(null);
    try {
      const outcome = await submitGrade({ wordId: d.word_id, cardType: "listening" }, known);
      setLastMove({ word: d.simplified, outcome });
    } catch (e) {
      setSaveError((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
          <ErrorState
            title="Couldn't load"
            text={`${error}. Check your connection.`}
            picture={<ListenIllustration label="" />}
            onRetry={() => void loadNext(drill?.word_id)}
          />
        )}

      {loading && !drill && <div className="skeleton h-[300px] rounded-card" />}

      {drill && (
        <>
          <audio ref={audioRef} src={drill.audio_path} preload="auto" className="hidden" />
          <ListenStage onPlay={replay} />

          <div role="group" aria-label="Tone pattern" className="grid grid-cols-2 gap-3">
            {drill.options.map((opt, i) => {
              const isAnswer = i === drill.answerIndex;
              const isPicked = i === picked;
              const showResult = picked !== null;
              let cls = "bg-surface text-ink";
              if (showResult && isAnswer) cls = "bg-lime text-on-color";
              else if (showResult && isPicked) cls = "bg-orange text-on-color";
              else if (showResult) cls = "bg-surface text-ink-soft";
              return (
                <button
                  key={i}
                  onClick={() => pick(i)}
                  disabled={picked !== null}
                  aria-pressed={isPicked}
                  className={`relative flex min-h-[96px] items-center justify-center gap-3 rounded-tile px-3 disabled:[filter:none] ${cls}`}
                >
                  <span className="flex items-center gap-1">
                    {opt.map((t, ti) => <ToneBar key={ti} tone={t} />)}
                  </span>
                  <span className="font-pinyin text-[22px] font-semibold">{formatTonePattern(opt)}</span>
                  {showResult && (isAnswer || isPicked) && (
                    <span className="absolute right-3 top-3">{isAnswer ? <CheckIcon size={16} /> : <CrossIcon size={16} />}</span>
                  )}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="space-y-2 rounded-card bg-surface p-5">
              <p className={`inline-flex items-center gap-2 text-[16px] font-bold ${picked === drill.answerIndex ? "text-lime" : "text-orange"}`}>
                {picked === drill.answerIndex ? <CheckIcon /> : <CrossIcon />}
                {picked === drill.answerIndex ? "Correct" : "Not quite"}
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <span lang="zh-CN" className="font-hanzi text-[28px] font-bold text-ink">{drill.simplified}</span>
                <span className="font-pinyin text-[18px] font-semibold text-lilac">{drill.pinyin}</span>
              </div>
              <p className="text-[15px] font-semibold text-ink-soft">{drill.english}</p>
              {saveError ? (
                <p className="text-[14px] font-semibold text-orange">
                  {saveError}{" "}
                  <button onClick={() => void save(drill, picked === drill.answerIndex)} className="min-h-[44px] underline">Retry</button>
                </p>
              ) : (
                lastMove?.word === drill.simplified && <BoxMoveNote word={lastMove.word} outcome={lastMove.outcome} />
              )}
            </div>
          )}

          {picked !== null && (
            <Button onClick={() => loadNext(drill.word_id)} className="w-full">Next <Arrow /></Button>
          )}

          {score.total > 0 && (
            <p className="text-center text-[14px] font-semibold text-ink-soft">
              {score.correct} of {score.total} right this session
            </p>
          )}
        </>
      )}
    </div>
  );
}

/** A tiny graphical hint for each tone (1 high, 2 rising, 3 dip, 4 falling, 5 flat). */
function ToneBar({ tone }: { tone: number }) {
  const PATHS: Record<number, string> = {
    1: "M2 8 L18 8",         // high flat
    2: "M2 14 L18 4",        // rising
    3: "M2 6 Q10 18 18 6",   // dip
    4: "M2 4 L18 14",        // falling
    5: "M2 11 L18 11",       // neutral (mid flat)
  };
  return (
    <svg width="28" height="24" viewBox="0 0 20 18" aria-hidden="true">
      <path d={PATHS[tone] ?? PATHS[5]} stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
