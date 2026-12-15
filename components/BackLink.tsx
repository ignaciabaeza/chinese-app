"use client";

// "Back" that really goes back. Close (×) and "Back" controls go to the
// previous page of this tab when there is one inside the app, and to a
// fallback route otherwise (page opened from a link, a new tab, a reload).
//
// NavHistoryTracker (mounted once in the layout) keeps a small stack of the
// in-app pages visited in this tab, in sessionStorage. A navigation that grew
// window.history is a push; one that lands on the page below the top is a
// back; anything else (router.replace, history.replaceState) replaces the top.
// Entries are pathnames, so query-only updates (?step=, ?level=) don't break it.

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, type MouseEvent, type ReactNode } from "react";

const KEY = "hanyu:nav-stack";
const LEN_KEY = "hanyu:nav-len";
const MAX = 50;

function readStack(): string[] {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as string[]; } catch { return []; }
}
function writeStack(stack: string[], historyLength: number) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(stack.slice(-MAX)));
    sessionStorage.setItem(LEN_KEY, String(historyLength));
  } catch { /* storage blocked: back falls back to the fallback route */ }
}

export function NavHistoryTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    const stack = readStack();
    const len = window.history.length;
    const prevLen = Number(sessionStorage.getItem(LEN_KEY) ?? "0");
    // A tab with a single history entry has nothing to go back to (also a new
    // tab, which may have copied its opener's sessionStorage).
    if (stack.length === 0 || len === 1) stack.splice(0, stack.length, pathname);
    else if (len > prevLen) stack.push(pathname);                        // push
    else if (stack.length >= 2 && stack[stack.length - 2] === pathname) stack.pop(); // back
    else stack[stack.length - 1] = pathname;                             // replace / reload
    writeStack(stack, len);
  }, [pathname, search]);
  return null;
}

/** True when this tab has an in-app page to go back to. */
export function canGoBack(): boolean {
  return window.history.length > 1 && readStack().length > 1;
}

/** Returns a function that goes back, or to `fallback` when there's no in-app history. */
export function useGoBack(fallback: string) {
  const router = useRouter();
  return useCallback(() => {
    if (canGoBack()) router.back();
    else router.push(fallback);
  }, [router, fallback]);
}

/**
 * A link that goes back. Its href is the fallback, so it still works with
 * JS off, middle-click or "open in new tab".
 */
export function BackLink({ fallback, className, children, ...rest }: {
  fallback: string; className?: string; children: ReactNode; "aria-label"?: string;
}) {
  const router = useRouter();
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (canGoBack()) { e.preventDefault(); router.back(); }
  }
  return <Link href={fallback} onClick={onClick} className={className} {...rest}>{children}</Link>;
}
