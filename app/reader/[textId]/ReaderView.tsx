"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AudioButton from "@/components/AudioButton";
import { CheckIcon, CrossIcon } from "@/components/ui";

type Segment = { t: string; w?: number; p?: true };

interface WordLookup {
  id: number;
  simplified: string;
  pinyin: string;
  meanings: string[];
  hsk2_level: number | null;
  hsk3_level: number | null;
  audio_path: string | null;
  in_deck: boolean;
  state: "new" | "learning" | "review" | "mature" | "unknown";
}

interface Props {
  segments: Segment[];
  /** Reading per segment, same order as `segments` (null = punctuation etc.). */
  pinyin: (string | null)[];
  initialKnowledge: Record<number, string>;
  signedIn: boolean;
}

export default function ReaderView({ segments, pinyin, initialKnowledge, signedIn }: Props) {
  const [showPinyin, setShowPinyin] = useState(false);
  const [active, setActive] = useState<{ wordId: number; anchor: DOMRect } | null>(null);
  const [knowledge, setKnowledge] = useState(initialKnowledge);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onScroll() { setActive(null); }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onWordClick = useCallback((e: React.MouseEvent<HTMLSpanElement>, wordId: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setActive({ wordId, anchor: rect });
  }, []);

  // Render: break into paragraphs on \n\n. Each item keeps its reading.
  type Item = { seg: Segment; py: string | null };
  const paragraphs: Item[][] = [];
  let current: Item[] = [];
  segments.forEach((s, i) => {
    if (s.t === "\n\n" || (s.p && s.t.includes("\n\n"))) {
      if (current.length) paragraphs.push(current);
      current = [];
      return;
    }
    current.push({ seg: s, py: pinyin[i] ?? null });
  });
  if (current.length) paragraphs.push(current);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          role="switch"
          aria-checked={showPinyin}
          onClick={() => setShowPinyin((v) => !v)}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-bold ${showPinyin ? "bg-ink text-on-color" : "bg-surface text-ink-soft"}`}
        >
          {showPinyin && <CheckIcon size={14} />}Show pinyin
        </button>
        {signedIn && (
          <div className="flex flex-wrap items-center gap-3 text-[13px] font-semibold text-ink-soft">
            <Legend state="new" label="new" />
            <Legend state="learning" label="learning" />
            <Legend state="review" label="known" />
            <Legend state="unknown" label="not in deck" />
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        lang="zh-CN"
        className="rounded-card bg-surface p-5 font-hanzi text-[24px] leading-relaxed text-ink sm:p-7"
      >
        {paragraphs.map((para, i) => (
          <p key={i} className="mb-3 whitespace-pre-wrap break-words" style={{ lineHeight: showPinyin ? 2.4 : 1.7 }}>
            {para.map(({ seg, py }, j) => {
              let node: React.ReactNode;
              if (seg.p) node = <span>{seg.t}</span>;
              else if (!seg.w) node = <span className="text-ink-soft">{seg.t}</span>;
              else node = (
                <Word
                  segment={seg}
                  state={knowledge[seg.w] ?? "unknown"}
                  onClick={(e) => onWordClick(e, seg.w!)}
                />
              );
              // Pinyin sits above each word as ruby text. The inline-block span
              // stops Chrome from spreading the reading across the word, which
              // splits a leading "Ā" into "A ¯".
              return showPinyin && py
                ? <ruby key={j} className="mx-[2px]">{node}<rt lang="zh-Latn-pinyin" className="font-pinyin text-[13px] font-semibold not-italic text-lilac"><span className="inline-block">{py}</span></rt></ruby>
                : <span key={j}>{node}</span>;
            })}
          </p>
        ))}
      </div>

      {active && (
        <WordPopover
          wordId={active.wordId}
          anchor={active.anchor}
          onClose={() => setActive(null)}
          onAdded={(state) =>
            setKnowledge((prev) => ({ ...prev, [active.wordId]: state }))
          }
        />
      )}
    </div>
  );
}

// ─── Word span ───────────────────────────────────────────────────────────────

// Knowledge states differ by line style as well as colour (never colour alone).
const WORD_STATE: Record<string, string> = {
  new: "underline decoration-lilac decoration-dotted decoration-2 underline-offset-[6px]",
  learning: "underline decoration-orange decoration-solid decoration-2 underline-offset-[6px]",
  review: "text-ink-soft",
  mature: "",
  unknown: "underline decoration-line decoration-dashed decoration-2 underline-offset-[6px]",
};

function Word({
  segment, state, onClick,
}: {
  segment: Segment;
  state: string;
  onClick: (e: React.MouseEvent<HTMLSpanElement>) => void;
}) {
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent<HTMLSpanElement>);
        }
      }}
      className={`cursor-pointer rounded-[6px] transition-colors hover:bg-line ${WORD_STATE[state] ?? WORD_STATE.unknown}`}
    >
      {segment.t}
    </span>
  );
}

function Legend({ state, label }: { state: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span lang="zh-CN" className={`font-hanzi text-[16px] text-ink ${WORD_STATE[state]}`}>字</span>
      {label}
    </span>
  );
}

// ─── Popover ─────────────────────────────────────────────────────────────────

function WordPopover({
  wordId, anchor, onClose, onAdded,
}: {
  wordId: number;
  anchor: DOMRect;
  onClose: () => void;
  onAdded: (state: string) => void;
}) {
  const [word, setWord] = useState<WordLookup | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setWord(null);
    fetch(`/api/words?id=${wordId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          if (data.error) setError(data.error);
          else setWord(data);
        }
      })
      .catch((e) => { if (!cancelled) setError((e as Error).message); });
    return () => { cancelled = true; };
  }, [wordId]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const popover = document.getElementById("word-popover");
      if (popover && !popover.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  async function addToDeck() {
    if (!word) return;
    setAdding(true);
    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wordId: word.id }),
      });
      if (res.ok) {
        onAdded("new");
        setWord({ ...word, in_deck: true, state: "new" });
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Add failed");
      }
    } finally {
      setAdding(false);
    }
  }

  // Position: anchor.top - height above, or below if no space
  const top = anchor.bottom + window.scrollY + 6;
  const left = Math.min(
    Math.max(8, anchor.left + window.scrollX - 120),
    window.scrollX + window.innerWidth - 320,
  );

  return (
    <div
      id="word-popover"
      role="dialog"
      aria-label={word ? `${word.simplified}: ${word.meanings[0] ?? ""}` : "Word"}
      className="absolute z-50 rounded-tile border-2 border-line bg-paper p-5 text-ink"
      style={{ top, left, width: "min(300px, calc(100vw - 16px))" }}
    >
      {!word && !error && (
        <div className="space-y-2" aria-busy="true"><div className="skeleton h-8 w-1/2" /><div className="skeleton h-4 w-3/4" /></div>
      )}
      {error && <p className="inline-flex items-center gap-2 text-[15px] font-semibold text-orange"><CrossIcon size={16} />{error}</p>}
      {word && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span lang="zh-CN" className="font-hanzi text-[32px] font-bold text-ink">{word.simplified}</span>
            <span className="font-pinyin text-[18px] font-semibold text-lilac">{word.pinyin}</span>
            {word.audio_path && (
              <AudioButton src={word.audio_path} size="sm" label={`Play ${word.simplified}`} />
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {word.hsk2_level != null && (
              <span className="rounded-full bg-lime px-2.5 py-0.5 text-[12px] font-bold text-on-color">HSK {word.hsk2_level}</span>
            )}
            <StateBadge state={word.state} />
          </div>
          <ol className="space-y-0.5 text-[15px]">
            {word.meanings.slice(0, 4).map((m, i) => (
              <li key={i}>
                <span className="text-ink-soft">{i + 1}.</span> {m}
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href={`/vocab/${encodeURIComponent(word.simplified)}`}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-[44px] items-center rounded-full bg-surface px-4 text-[14px] font-bold text-ink"
              onClick={() => onClose()}
            >
              Full detail ↗
            </Link>
            {!word.in_deck && (
              <button
                onClick={addToDeck}
                disabled={adding}
                className="inline-flex min-h-[44px] items-center rounded-full bg-lilac px-4 text-[14px] font-bold text-on-color"
              >
                {adding ? "Adding…" : "+ Review deck"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StateBadge({ state }: { state: string }) {
  const cls =
    state === "new" ? "bg-lilac text-on-color"
    : state === "learning" ? "bg-orange text-on-color"
    : state === "review" || state === "mature" ? "bg-white text-on-color"
    : "bg-surface text-ink-soft";
  return <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${cls}`}>{state}</span>;
}
