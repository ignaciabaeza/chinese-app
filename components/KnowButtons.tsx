"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The one self-grading format used by every card page: "Don't know" / "Know it"
 * (keys 1 / 2). Graded cards move between Leitner boxes (lib/leitner-rules.ts).
 */
export default function KnowButtons({
  onMiss, onKnow, disabled = false, suggested,
}: {
  onMiss: () => void;
  onKnow: () => void;
  disabled?: boolean;
  /** Fill the suggested button (writing: based on stroke mistakes). */
  suggested?: "miss" | "know";
}) {
  // The answer just given (click or key 1/2) shows filled for a moment, so it's
  // clear which one registered. The page does the grading; this only lights up.
  const [flash, setFlash] = useState<"miss" | "know" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  function light(id: "miss" | "know") {
    setFlash(id);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlash(null), 450);
  }
  useEffect(() => {
    if (disabled) return;
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) return;
      if (e.key === "1") light("miss");
      if (e.key === "2") light("know");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [disabled]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const buttons = [
    { id: "miss", label: "Don't know", key: "1", color: "var(--accent-rose)", onClick: onMiss },
    { id: "know", label: "Know it",    key: "2", color: "var(--accent-gold)", onClick: onKnow },
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-2">
      {buttons.map((b) => {
        const filled = suggested === b.id || flash === b.id;
        return (
          <button
            key={b.id}
            onClick={() => { light(b.id); b.onClick(); }}
            disabled={disabled}
            className={`py-3 rounded-xl text-sm font-semibold transition-all${flash === b.id ? " know-flash" : ""}`}
            style={{
              filter: disabled && flash !== b.id ? "var(--dim-filter)" : "none",
              background: filled ? b.color : "transparent",
              border: `1.5px solid ${b.color}`,
              color: filled ? "var(--bg-parchment)" : b.color,
              fontFamily: "var(--font-raleway), Verdana, sans-serif",
              letterSpacing: "0.05em",
            }}
          >
            <div>{b.label}</div>
            <div className="text-xs mt-0.5">[{b.key}]</div>
          </button>
        );
      })}
    </div>
  );
}
