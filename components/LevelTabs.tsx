"use client";

import { STUDY_LEVELS, type StudyLevel } from "@/lib/leitner-rules";

export type LevelChoice = "all" | StudyLevel;

/** All · HSK 1 … HSK 5 pills for study pages that filter by HSK level. Active pill is lime. */
export default function LevelTabs({ value, onChange }: { value: LevelChoice; onChange: (l: LevelChoice) => void }) {
  const items: LevelChoice[] = ["all", ...STUDY_LEVELS];
  return (
    <div role="radiogroup" aria-label="HSK level" className="flex gap-2 overflow-x-auto pb-1">
      {items.map((l) => {
        const active = l === value;
        return (
          <button
            key={String(l)}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(l)}
            className={`min-h-[44px] flex-1 whitespace-nowrap rounded-full px-4 text-[14px] font-bold ${active ? "bg-lime text-on-color" : "bg-surface text-ink"}`}
          >
            {l === "all" ? "All" : `HSK ${l}`}
          </button>
        );
      })}
    </div>
  );
}
