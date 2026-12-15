"use client";

/**
 * HanziWriter quiz mode for a single character. Reports a rating-derived
 * stroke-correctness summary up to the parent when the character is finished.
 *
 *   onComplete({ totalMistakes, strokesNumber }) — fired once per char.
 */

import { useEffect, useRef, useState } from "react";

interface Props {
  char: string;
  size?: number;
  onComplete: (summary: { totalMistakes: number; strokesNumber: number }) => void;
  resetKey?: number; // bump to force re-mount of quiz on the same char
}

export default function HanziQuiz({ char, size = 280, onComplete, resetKey = 0 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsHint, setNeedsHint] = useState(false);
  // Strokes drawn so far / in the character (from HanziWriter's quiz callbacks).
  const [strokes, setStrokes] = useState<{ done: number; total: number } | null>(null);
  const [restart, setRestart] = useState(0);
  const writerRef = useRef<{ showHintAfterMisses?: (n: number) => void; quiz: (opts: object) => void; animateCharacter: () => void } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { default: HanziWriter } = await import("hanzi-writer");
        if (cancelled || !ref.current) return;
        ref.current.innerHTML = "";
        const writer = HanziWriter.create(ref.current, char, {
          width: size,
          height: size,
          padding: 6,
          showCharacter: false,
          showOutline: true,
          strokeColor: "#222222",
          outlineColor: "#C8C8C8",
          drawingColor: "#AB93E0",
          drawingWidth: 30,
          highlightColor: "#AB93E0",
        });
        writerRef.current = writer as unknown as typeof writerRef.current;
        writer.quiz({
          showHintAfterMisses: 3,
          onComplete: (summary: { totalMistakes: number; strokesNumber?: number }) => {
            onComplete({
              totalMistakes: summary.totalMistakes ?? 0,
              strokesNumber: summary.strokesNumber ?? 0,
            });
          },
          onMistake: () => setNeedsHint(true),
          onCorrectStroke: (d: { strokeNum: number; strokesRemaining: number }) => {
            setNeedsHint(false);
            setStrokes({ done: d.strokeNum + 1, total: d.strokeNum + 1 + d.strokesRemaining });
          },
        });
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [char, size, onComplete, resetKey, restart]);

  // A new character (or a restart) starts from stroke 1.
  const [shownFor, setShownFor] = useState(`${char}|${resetKey}|${restart}`);
  if (shownFor !== `${char}|${resetKey}|${restart}`) {
    setShownFor(`${char}|${resetKey}|${restart}`);
    setStrokes(null);
    setNeedsHint(false);
  }

  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-2 rounded-card bg-surface p-4"
        style={{ width: size, height: size }}
      >
        <div lang="zh-CN" className="font-hanzi text-ink-soft" style={{ fontSize: size * 0.4 }}>{char}</div>
        <div className="text-center text-[14px] font-semibold text-ink-soft">Stroke data unavailable</div>
      </div>
    );
  }

  return (
    <div className="w-full" style={{ maxWidth: size }}>
      <div className="relative overflow-hidden rounded-card bg-ink" style={{ width: size, height: size }}>
        {/* Writing guides (田字格) */}
        <svg aria-hidden="true" className="absolute inset-0" width={size} height={size}>
          <line x1={size / 2} y1="12" x2={size / 2} y2={size - 12} stroke="#B9B9B9" strokeWidth="2" strokeDasharray="7 7" />
          <line x1="12" y1={size / 2} x2={size - 12} y2={size / 2} stroke="#B9B9B9" strokeWidth="2" strokeDasharray="7 7" />
        </svg>
        <div
          ref={ref}
          role="img"
          aria-label={`Practice writing ${char}`}
          className="relative touch-none"
          style={{ width: size, height: size }}
        />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-[15px]">
        <span className="font-bold text-ink">{strokes ? `Stroke ${Math.min(strokes.done + 1, strokes.total)} of ${strokes.total}` : "Stroke 1"}</span>
        <span className="text-right font-semibold text-ink-soft">
          {needsHint ? "A hint appears after 3 misses" : "Draw the next stroke"}
        </span>
      </div>
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={() => setRestart((r) => r + 1)}
          aria-label="Start this character again"
          title="Start again"
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-surface text-ink hover:bg-line"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" /></svg>
        </button>
      </div>
    </div>
  );
}
