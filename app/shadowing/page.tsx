"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import DeckPicker from "@/components/DeckPicker";
import LevelTabs, { type LevelChoice } from "@/components/LevelTabs";
import { ListenIllustration, SpeakIllustration } from "@/components/Illustrations";
import { Notice } from "@/components/StudyScreens";
import { Arrow, CheckIcon, ErrorState, StudyShell, StudyTopBar } from "@/components/ui";

interface ShadowWord {
  id: number;
  simplified: string;
  pinyin: string;
  english: string;
  audio_path: string;
  level: number | null;
}

type RecState = "idle" | "asking" | "recording" | "have-recording" | "denied";

export default function ShadowingPage() {
  const { user } = useAuth();
  const [level, setLevel] = useState<LevelChoice>("all");
  const [deckId, setDeckId] = useState<number | null>(null);
  const [sentence, setSentence] = useState<ShadowWord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [loops, setLoops] = useState(1);
  const [loopsLeft, setLoopsLeft] = useState(0);
  const [recState, setRecState] = useState<RecState>("idle");
  const [userBlobUrl, setUserBlobUrl] = useState<string | null>(null);
  const [sessionCount, setSessionCount] = useState(0);

  const nativeAudioRef = useRef<HTMLAudioElement | null>(null);
  const userAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const loadNext = useCallback(async (excludeId?: number, lvl: LevelChoice = level, deck: number | null = deckId) => {
    setError(null);
    setLoading(true);
    setRecState("idle");
    if (userBlobUrl) {
      URL.revokeObjectURL(userBlobUrl);
      setUserBlobUrl(null);
    }
    try {
      const params = new URLSearchParams();
      if (deck != null) params.set("deck", String(deck));
      else if (lvl !== "all") params.set("level", String(lvl));
      if (excludeId) params.set("exclude", String(excludeId));
      const qs = params.size ? `?${params}` : "";
      const res = await fetch(`/api/shadowing/next${qs}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Fetch failed: ${res.status}`);
        setSentence(null);
        return;
      }
      const data: ShadowWord = await res.json();
      setSentence(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [userBlobUrl, level, deckId]);

  function changeLevel(l: LevelChoice) {
    setLevel(l);
    loadNext(undefined, l);
  }

  function changeDeck(d: number | null) {
    setDeckId(d);
    loadNext(undefined, level, d);
  }

  useEffect(() => { loadNext(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Native playback with loop support.
  const playNative = useCallback(() => {
    const el = nativeAudioRef.current;
    if (!el) return;
    try { el.currentTime = 0; } catch {}
    setLoopsLeft(loops - 1);
    el.play().catch(() => { /* autoplay blocked */ });
  }, [loops]);

  function onNativeEnded() {
    if (loopsLeft > 0) {
      setLoopsLeft((n) => n - 1);
      const el = nativeAudioRef.current;
      if (el) { try { el.currentTime = 0; } catch {}; el.play().catch(() => {}); }
    }
  }

  // Recorder lifecycle.
  async function startRecording() {
    if (recState === "recording") return;
    setRecState("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        setUserBlobUrl(url);
        setRecState("have-recording");
        setSessionCount((n) => n + 1);
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setRecState("recording");
    } catch {
      setRecState("denied");
    }
  }

  function stopRecording() {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }

  function playUser() {
    const el = userAudioRef.current;
    if (!el) return;
    try { el.currentTime = 0; } catch {}
    el.play().catch(() => {});
  }

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (userBlobUrl) URL.revokeObjectURL(userBlobUrl);
    };
  }, [userBlobUrl]);

  const recording = recState === "recording";
  return (
    <StudyShell>
      <StudyTopBar closeHref="/practice" title="Shadowing" />
      <div className="mt-3 space-y-4 animate-fade-up">
        {user && <DeckPicker value={deckId} onChange={changeDeck} />}
        {deckId == null && <LevelTabs value={level} onChange={changeLevel} />}

        {error && (
          <ErrorState
            title="Couldn't load"
            text={`${error}. Check your connection.`}
            picture={<ListenIllustration label="" />}
            onRetry={() => void loadNext(sentence?.id)}
          />
        )}

        {loading && !sentence && <div className="skeleton h-[340px] rounded-card" />}

        {sentence && (
          <>
            {/* Word */}
            <div className="relative overflow-hidden rounded-card bg-lime text-on-color">
              <div className="relative z-[1] p-6 pb-0">
                {sentence.level != null && (
                  <span className="mb-3 inline-block rounded-full bg-paper px-3 py-1 text-[13px] font-bold text-ink">HSK {sentence.level}</span>
                )}
                <p lang="zh-CN" className="break-all font-hanzi text-[64px] font-bold leading-[1.1] sm:text-[76px]">{sentence.simplified}</p>
                <p className="mt-1">
                  {showPinyin && <span className="font-pinyin text-[24px] font-semibold">{sentence.pinyin}</span>}
                  {showPinyin && showEnglish && " "}
                  {showEnglish && <span className="font-display text-[19px]">{sentence.english}</span>}
                </p>
              </div>
              <div className="mx-auto -mb-px mt-2 w-[230px]"><SpeakIllustration label="" char={Array.from(sentence.simplified).at(-1)} /></div>
            </div>

            {/* Display options */}
            <div className="flex flex-wrap items-center gap-2">
              <Toggle on={showPinyin} onChange={setShowPinyin}>Pinyin</Toggle>
              <Toggle on={showEnglish} onChange={setShowEnglish}>English</Toggle>
              <label className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface pl-4 pr-2 text-[14px] font-bold text-ink">
                Plays
                <select
                  value={loops}
                  onChange={(e) => setLoops(parseInt(e.target.value, 10))}
                  className="min-h-[36px] rounded-full bg-paper px-3 text-ink"
                >
                  {[1, 2, 3, 5].map((n) => <option key={n} value={n}>×{n}</option>)}
                </select>
              </label>
            </div>

            <audio ref={nativeAudioRef} src={sentence.audio_path} onEnded={onNativeEnded} preload="auto" className="hidden" />
            {userBlobUrl && <audio ref={userAudioRef} src={userBlobUrl} className="hidden" />}

            {/* Native / You */}
            <PlayRow
              tone="lilac"
              title="Native speaker"
              detail={loopsLeft > 0 ? `Playing · ${loopsLeft + 1} left` : loops > 1 ? `Plays ${loops} times` : "Listen first"}
              onPlay={playNative}
            />
            <PlayRow
              tone="lime"
              title="You"
              detail={userBlobUrl ? "Your last recording" : "Record yourself to compare"}
              onPlay={userBlobUrl ? playUser : undefined}
            />

            {recState === "denied" && (
              <Notice kind="error">Microphone access denied. Allow it in your browser settings to record.</Notice>
            )}

            {/* Record / Next */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center pt-2">
              <span className="text-[16px] font-bold text-ink-soft" aria-live="polite">
                {recording ? "Recording…" : recState === "have-recording" ? "Record again" : "Record"}
              </span>
              <button
                onClick={recording ? stopRecording : startRecording}
                disabled={recState === "asking"}
                aria-label={recording ? "Stop recording" : "Record yourself"}
                className={`flex h-[92px] w-[92px] items-center justify-center rounded-full text-on-color ${recording ? "bg-lime" : "bg-orange"}`}
              >
                {recording ? (
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
                ) : (
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                )}
              </button>
              <button
                onClick={() => loadNext(sentence.id)}
                className="inline-flex min-h-[44px] items-center justify-end gap-2 justify-self-end text-[17px] font-bold text-ink"
              >
                Next <Arrow />
              </button>
            </div>

            {sessionCount > 0 && (
              <p className="text-center text-[14px] font-semibold text-ink-soft">
                {sessionCount} shadowed this session
              </p>
            )}
          </>
        )}
      </div>
    </StudyShell>
  );
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-bold ${on ? "bg-ink text-on-color" : "bg-surface text-ink-soft"}`}
    >
      {on && <CheckIcon size={14} />}{children}
    </button>
  );
}

function PlayRow({ tone, title, detail, onPlay }: { tone: "lilac" | "lime"; title: string; detail: string; onPlay?: () => void }) {
  return (
    <div className="flex items-center gap-4 rounded-tile bg-surface p-4">
      <button
        onClick={onPlay}
        disabled={!onPlay}
        aria-label={`Play: ${title}`}
        className={`flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full text-on-color ${tone === "lilac" ? "bg-lilac" : "bg-lime"}`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06A7 7 0 0 1 14 18.7v2.07a9 9 0 0 0 0-17.54z" /></svg>
      </button>
      <div className="min-w-0">
        <p className="text-[16px] font-bold text-ink">{title}</p>
        <p className="text-[14px] font-semibold text-ink-soft">{detail}</p>
      </div>
    </div>
  );
}
