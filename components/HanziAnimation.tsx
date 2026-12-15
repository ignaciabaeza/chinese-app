"use client";

/**
 * Loops the stroke-order animation for a single character using HanziWriter.
 * Stroke data is fetched at runtime from the hanzi-writer CDN — no install
 * of `hanzi-writer-data` needed for development. Click to restart.
 */

import { useEffect, useRef, useState } from "react";

interface Props {
  char: string;
  size?: number;
  showOutline?: boolean;
}

export default function HanziAnimation({ char, size = 140, showOutline = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const writerRef = useRef<{ animateCharacter: () => void; loopCharacterAnimation: () => void } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const id = `hanzi-${char}-${size}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Dynamic import — HanziWriter is a window-dependent module.
        const { default: HanziWriter } = await import("hanzi-writer");
        if (cancelled || !ref.current) return;
        // Clear any prior render
        ref.current.innerHTML = "";
        const writer = HanziWriter.create(ref.current, char, {
          width: size,
          height: size,
          padding: 4,
          showOutline,
          strokeColor: "#AB93E0",          // lilac
          outlineColor: "#4A4A4A",
          radicalColor: "#DCF57A",         // lime (when known)
          delayBetweenStrokes: 90,
          strokeAnimationSpeed: 0.9,
        });
        writerRef.current = writer as unknown as typeof writerRef.current;
        writer.loopCharacterAnimation();
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [char, size, showOutline]);

  if (error) {
    return (
      <div
        ref={ref}
        id={id}
        lang="zh-CN"
        className="flex flex-none items-center justify-center rounded-[16px] bg-paper font-hanzi text-ink-soft"
        style={{ width: size, height: size, fontSize: size * 0.55 }}
        title={`stroke data unavailable: ${error}`}
      >
        {char}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      id={id}
      role="img"
      aria-label={`Stroke order for ${char}`}
      className="flex-none cursor-pointer rounded-[16px] bg-paper"
      style={{ width: size, height: size }}
      onClick={() => writerRef.current?.animateCharacter()}
    />
  );
}
