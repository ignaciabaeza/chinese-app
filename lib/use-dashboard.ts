"use client";

// One shared copy of /api/dashboard for the client: the nav bar (streak,
// goal ring), Learn, Practice and Me read it without each fetching. It is
// refreshed when the signed-in user changes or a page calls refresh().

import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { DashboardData } from "@/lib/dashboard";

let data: DashboardData | null = null;
let loadedFor: string | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

/** Fetch again (e.g. after a review session). */
export function refreshDashboard(): Promise<void> {
  inflight = fetch("/api/dashboard")
    .then((r) => (r.ok ? r.json() : null))
    .then((d: DashboardData | null) => { data = d; emit(); })
    .catch(() => {})
    .finally(() => { inflight = null; });
  return inflight;
}

export function useDashboard(): DashboardData | null {
  const { user, loading } = useAuth();
  const userId = user?.id ?? null;
  useEffect(() => {
    if (loading) return;
    if (!userId) {
      if (data) { data = null; loadedFor = null; emit(); }
      return;
    }
    if (loadedFor === userId || inflight) return;
    loadedFor = userId;
    void refreshDashboard();
  }, [userId, loading]);
  const snap = useSyncExternalStore(subscribe, () => data, () => null);
  return userId ? snap : null;
}

/** Reviews a day that fill the goal ring. */
export const DAILY_GOAL = 20;
