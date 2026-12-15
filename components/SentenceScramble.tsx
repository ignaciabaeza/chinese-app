"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, CheckIcon, CrossIcon } from "@/components/ui";

interface Props {
  /** Tokens in their CORRECT order. */
  tokens: string[];
  /** Pinyin shown above each chip, same order as tokens (optional). */
  pinyin?: string[];
  /** English translation shown after a successful check. */
  english?: string;
}

type Verdict = "idle" | "correct" | "wrong";

/**
 * Click-to-arrange sentence scramble. Bottom row is the token bank (shuffled);
 * top row is the user's answer. Tap a chip in the bank to send it up; tap a
 * chip in the answer to send it back. "Check" compares positional equality.
 */
export default function SentenceScramble({ tokens, pinyin, english }: Props) {
  // Each chip carries its original index so we can compare without ambiguity
  // when tokens repeat (e.g. 我 appearing twice).
  type Chip = { idx: number; t: string; p?: string };

  const initial: Chip[] = useMemo(
    () => tokens.map((t, idx) => ({ idx, t, p: pinyin?.[idx] })),
    [tokens, pinyin],
  );

  const [bank, setBank] = useState<Chip[]>([]);
  const [answer, setAnswer] = useState<Chip[]>([]);
  const [verdict, setVerdict] = useState<Verdict>("idle");

  // Shuffle on mount and whenever `tokens` change.
  useEffect(() => {
    const shuffled = [...initial];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    // If the shuffle happens to produce the original order, swap the first two
    // chips so the exercise is never a no-op.
    if (shuffled.length >= 2 && shuffled.every((c, i) => c.idx === i)) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    setBank(shuffled);
    setAnswer([]);
    setVerdict("idle");
  }, [initial]);

  function pickFromBank(chip: Chip) {
    if (verdict !== "idle") return;
    setBank((b) => b.filter((c) => c.idx !== chip.idx));
    setAnswer((a) => [...a, chip]);
  }

  function popFromAnswer(chip: Chip) {
    if (verdict !== "idle") return;
    setAnswer((a) => a.filter((c) => c.idx !== chip.idx));
    setBank((b) => [...b, chip]);
  }

  function check() {
    if (answer.length !== tokens.length) return;
    const correct = answer.every((c, i) => c.idx === i);
    setVerdict(correct ? "correct" : "wrong");
  }

  function reset() {
    const shuffled = [...initial];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setBank(shuffled);
    setAnswer([]);
    setVerdict("idle");
  }

  const slotsToFill = tokens.length - answer.length;

  const full = answer.length === tokens.length;
  const answerBox = verdict === "correct"
    ? "border-lime"
    : verdict === "wrong"
      ? "border-orange"
      : "border-dashed border-line";
  return (
    <div className="space-y-4 rounded-tile bg-surface p-5">
      <div className="flex items-baseline justify-between">
        <span className="text-[15px] font-bold text-ink">Arrange the sentence</span>
        <span className="text-[14px] font-semibold text-ink-soft">{answer.length}/{tokens.length}</span>
      </div>

      {/* Answer row */}
      <div className={`flex min-h-[72px] flex-wrap items-center gap-2 rounded-tile border-2 bg-paper p-3 ${answerBox}`}>
        {answer.map((c) => (
          <Chip key={`a-${c.idx}`} chip={c} onClick={() => popFromAnswer(c)} variant="answer" verdict={verdict} />
        ))}
        {Array.from({ length: slotsToFill }).map((_, i) => (
          <span key={`slot-${i}`} aria-hidden="true" className="inline-block h-[3px] w-9 rounded-full bg-line" />
        ))}
      </div>

      {/* Bank */}
      <div className="flex min-h-[48px] flex-wrap gap-2">
        {bank.map((c) => (
          <Chip key={`b-${c.idx}`} chip={c} onClick={() => pickFromBank(c)} variant="bank" verdict={verdict} />
        ))}
        {bank.length === 0 && verdict === "idle" && (
          <span className="text-[14px] text-ink-soft">(all chips placed — tap one in the answer to take it back)</span>
        )}
      </div>

      {/* Result + buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 text-[15px] font-bold" aria-live="polite">
          {verdict === "correct" && (
            <span className="inline-flex items-start gap-2 text-lime">
              <span className="mt-0.5 flex-none"><CheckIcon /></span>
              <span className="break-words">Correct{english ? ` — ${english}` : ""}</span>
            </span>
          )}
          {verdict === "wrong" && (
            <span className="inline-flex items-center gap-2 text-orange">
              <CrossIcon /> Not quite — try again
            </span>
          )}
        </div>
        {verdict === "idle" ? (
          <Button onClick={check} disabled={!full}>Check</Button>
        ) : (
          <Button onClick={reset}>Try again</Button>
        )}
      </div>
    </div>
  );
}

function Chip({ chip, onClick, variant, verdict }: {
  chip: { idx: number; t: string; p?: string }; onClick: () => void; variant: "bank" | "answer"; verdict: Verdict;
}) {
  const answerCls = verdict === "correct"
    ? "bg-lime text-on-color"
    : verdict === "wrong"
      ? "bg-orange text-on-color"
      : "bg-lilac text-on-color";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-[16px] px-3 py-1.5 transition-colors ${variant === "answer" ? answerCls : "bg-line text-ink hover:bg-paper"}`}
    >
      {chip.p && (
        <span className={`font-pinyin text-[12px] font-semibold leading-none ${variant === "answer" ? "" : "text-lilac"}`}>
          {chip.p}
        </span>
      )}
      <span lang="zh-CN" className="font-hanzi text-[20px] leading-tight">{chip.t}</span>
    </button>
  );
}
