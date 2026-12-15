"use client";

// The HSK level picked on Learn (top bar selector), kept in localStorage.

import { useSyncExternalStore } from "react";
import type { HSKLevel } from "@/lib/types";

export const COURSE_LEVELS: HSKLevel[] = [1, 2, 3, 4];
const KEY = "hihanzi:learn-level";
const listeners = new Set<() => void>();

function read(): HSKLevel {
  const n = Number(window.localStorage.getItem(KEY));
  return COURSE_LEVELS.includes(n as HSKLevel) ? (n as HSKLevel) : 1;
}

export function setLearnLevel(l: HSKLevel) {
  window.localStorage.setItem(KEY, String(l));
  listeners.forEach((f) => f());
}

export function useLearnLevel(): HSKLevel {
  return useSyncExternalStore(
    (f) => { listeners.add(f); return () => { listeners.delete(f); }; },
    read,
    () => 1 as HSKLevel,
  );
}
