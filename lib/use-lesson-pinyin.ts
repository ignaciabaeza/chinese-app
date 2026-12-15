"use client";

// Lesson pinyin preference, one per HSK level, kept in localStorage.
// Default: shown for HSK 1–2 (beginners read through pinyin), hidden from
// HSK 3 on. The lesson stepper has one "Pinyin" switch that covers every step.

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "lesson-pinyin-change";
const key = (level: number) => `hanyu:lesson-pinyin:hsk${level}`;

export const pinyinDefault = (level: number) => level <= 2;

// Used when localStorage is blocked (private mode), so the switch still works.
const memory = new Map<number, boolean>();

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function read(level: number): boolean {
  try {
    const v = window.localStorage.getItem(key(level));
    if (v === "1") return true;
    if (v === "0") return false;
  } catch { /* storage blocked: use the in-memory value */ }
  return memory.get(level) ?? pinyinDefault(level);
}

export function useLessonPinyin(level: number): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, () => read(level), () => pinyinDefault(level));
  const set = useCallback((v: boolean) => {
    memory.set(level, v);
    try { window.localStorage.setItem(key(level), v ? "1" : "0"); } catch { /* ignore */ }
    window.dispatchEvent(new Event(EVENT));
  }, [level]);
  return [on, set];
}
