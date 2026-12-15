"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import DeckPicker from "@/components/DeckPicker";
import LevelTabs, { type LevelChoice } from "@/components/LevelTabs";
import DictationDrill from "@/components/DictationDrill";
import ToneDrill from "@/components/ToneDrill";
import { Segmented, StudyShell, StudyTopBar } from "@/components/ui";

type Mode = "dictation" | "tones";

export default function ListeningPage() {
  return (
    <Suspense fallback={null}>
      <ListeningInner />
    </Suspense>
  );
}

function ListeningInner() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("dictation");
  // ?deck=ID preselects one of the user's decks.
  const [deckId, setDeckId] = useState<number | null>(() => {
    const d = searchParams.get("deck");
    return d && /^\d+$/.test(d) ? Number(d) : null;
  });
  const deck = user ? deckId : null;
  const [level, setLevel] = useState<LevelChoice>("all");

  return (
    <StudyShell>
      <StudyTopBar closeHref="/practice" title="Listening" />
      <div className="mt-3 space-y-4 animate-fade-up">
        <Segmented
          label="Drill"
          value={mode}
          onChange={setMode}
          options={[{ value: "dictation", label: "Dictation" }, { value: "tones", label: "Tones" }]}
        />
        <p className="text-[14px] font-semibold text-ink-soft">
          {mode === "dictation"
            ? deck != null ? "Hear sentences that use your deck's words, write them back." : "Hear a sentence, write it back in characters."
            : "Hear a word, pick its tones. Answers update the word's listening progress."}
        </p>

        {user && <DeckPicker value={deckId} onChange={setDeckId} />}
        {deck == null && <LevelTabs value={level} onChange={setLevel} />}

        {mode === "dictation"
          ? <DictationDrill key={`d-${deck ?? level}`} deckId={deck} level={level} />
          : <ToneDrill key={`t-${deck ?? level}`} deckId={deck} level={level} />}
      </div>
    </StudyShell>
  );
}
