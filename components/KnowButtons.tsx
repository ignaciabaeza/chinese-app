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
    { id: "miss", label: "Don't know", key: "1", fill: "bg-orange", onClick: onMiss },
    { id: "know", label: "Know it",    key: "2", fill: "bg-lime",   onClick: onKnow },
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-3">
      {buttons.map((b) => {
        const lit = suggested === b.id || flash === b.id;
        return (
          <button
            key={b.id}
            onClick={() => { light(b.id); b.onClick(); }}
            disabled={disabled}
            aria-keyshortcuts={b.key}
            className={`min-h-[60px] rounded-full ${b.fill} text-[17px] font-bold text-on-color${flash === b.id ? " know-flash" : ""}${lit ? " outline outline-[3px] outline-offset-[3px] outline-ink" : ""}`}
            style={{ filter: disabled && flash !== b.id ? "var(--dim-filter)" : "none" }}
          >
            {b.label}
            <span className="sr-only"> (key {b.key})</span>
          </button>
        );
      })}
    </div>
  );
}
