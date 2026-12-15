"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelChoice } from "@/components/LevelTabs";
import ListenStage from "@/components/ListenStage";
import { ListenIllustration } from "@/components/Illustrations";
import { Arrow, Button, CheckIcon, CrossIcon, ErrorState } from "@/components/ui";

interface Sentence {
  id: number;
  simplified: string;
  pinyin: string | null;
  english: string;
  audio_path: string;
}

export default function DictationDrill({ deckId = null, level = "all" }: { deckId?: number | null; level?: LevelChoice }) {
  const [sentence, setSentence] = useState<Sentence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [streak, setStreak] = useState({ correct: 0, total: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadNext = useCallback(async (excludeId?: number) => {
    setError(null);
    setLoading(true);
    setRevealed(false);
    setInput("");
    try {
      const params = new URLSearchParams();
      if (excludeId) params.set("exclude", String(excludeId));
      if (deckId != null) params.set("deck", String(deckId));
      else if (level !== "all") params.set("level", String(level));
      const res = await fetch(`/api/listening/dictation/next?${params}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Fetch failed: ${res.status}`);
        return;
      }
      const data: Sentence = await res.json();
      setSentence(data);
      // Autoplay
      setTimeout(() => {
        audioRef.current?.play().catch(() => {});
        inputRef.current?.focus();
      }, 50);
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

  function check() {
    if (!sentence) return;
    const expected = stripPunct(sentence.simplified);
    const got = stripPunct(input);
    const correct = expected === got;
    setRevealed(true);
    setStreak((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      if (revealed) loadNext(sentence?.id);
      else check();
    }
  }

  const correct = sentence != null && stripPunct(input) === stripPunct(sentence.simplified);
  return (
    <div className="space-y-4">
      {error && (
          <ErrorState
            title="Couldn't load"
            text={`${error}. Check your connection.`}
            picture={<ListenIllustration label="" />}
            onRetry={() => void loadNext(sentence?.id)}
          />
        )}

      {loading && !sentence && <div className="skeleton h-[300px] rounded-card" />}

      {sentence && (
        <>
          <audio ref={audioRef} src={sentence.audio_path} preload="auto" className="hidden" />
          <ListenStage onPlay={replay} />

          <label className="block">
            <span className="mb-2 block text-[16px] font-bold text-ink">Type what you hear</span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              disabled={revealed}
              placeholder="汉字"
              lang="zh-CN"
              className="input-parchment min-h-[64px] w-full !rounded-tile font-hanzi !text-[26px]"
            />
          </label>

          {revealed && (
            <div className="space-y-3 rounded-card bg-surface p-5">
              <p className={`inline-flex items-center gap-2 text-[16px] font-bold ${correct ? "text-lime" : "text-orange"}`}>
                {correct ? <CheckIcon /> : <CrossIcon />}{correct ? "Correct" : "Not quite: compare"}
              </p>
              <CharDiff expected={sentence.simplified} got={input} />
              {sentence.pinyin && <p className="font-pinyin text-[17px] font-semibold text-lilac">{sentence.pinyin}</p>}
              <p className="text-[15px] font-semibold text-ink-soft">{sentence.english}</p>
            </div>
          )}

          {!revealed ? (
            <Button onClick={check} disabled={input.trim().length === 0} className="w-full">Check</Button>
          ) : (
            <Button onClick={() => loadNext(sentence.id)} className="w-full">Next <Arrow /></Button>
          )}

          {streak.total > 0 && (
            <p className="text-center text-[14px] font-semibold text-ink-soft">
              {streak.correct} of {streak.total} right this session
            </p>
          )}
        </>
      )}
    </div>
  );
}

function stripPunct(s: string): string {
  return s.replace(/[\s。，！？、,.\?!;:'"“”‘’《》()（）]/g, "");
}

function CharDiff({ expected, got }: { expected: string; got: string }) {
  // Character-level diff against the expected answer. Punctuation in the
  // expected string is rendered in muted color but never marked wrong.
  const gotClean = stripPunct(got);
  const expChars = Array.from(expected);
  let gi = 0;
  return (
    <div lang="zh-CN" className="flex flex-wrap gap-y-1 font-hanzi text-[26px] text-ink">
      {expChars.map((ec, i) => {
        const isPunct = stripPunct(ec) === "";
        if (isPunct) {
          return <span key={i} className="text-ink-soft">{ec}</span>;
        }
        const guess = gotClean[gi];
        gi++;
        const match = guess === ec;
        // A wrong character is orange, underlined and labelled (not colour alone).
        return (
          <span
            key={i}
            className={match ? "px-0.5" : "border-b-[3px] border-orange px-0.5 text-orange"}
            title={match ? "" : `you typed: ${guess ?? "—"}`}
          >
            {ec}
            {!match && <span className="sr-only"> (you typed {guess ?? "nothing"})</span>}
          </span>
        );
      })}
    </div>
  );
}
