"use client";

// Five tabs: Learn (home), Lessons (course), Practice, Library, Me.
// Phones: a top bar (logo, streak, goal ring; HSK picker on Learn) and a
// fixed 68 px bottom tab bar, active tab in lime. From md up: one top bar
// with the tabs in the middle, the active one in a white pill.
// Study screens (lesson, review, drills) show no navigation: they have
// their own close button and progress bar (components/ui StudyTopBar).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { GoalRing, Streak } from "@/components/ui";
import { DAILY_GOAL, useDashboard } from "@/lib/use-dashboard";
import { COURSE_LEVELS, setLearnLevel, useLearnLevel } from "@/lib/learn-level";
import type { HSKLevel } from "@/lib/types";

type IconName = "learn" | "lessons" | "practice" | "library" | "me";

const links: { href: string; label: string; icon: IconName; match: string[] }[] = [
  { href: "/",         label: "Learn",    icon: "learn",    match: ["/"] },
  { href: "/course",   label: "Lessons",  icon: "lessons",  match: ["/course", "/workbook"] },
  { href: "/practice", label: "Practice", icon: "practice", match: ["/practice", "/review", "/writing", "/listening", "/shadowing", "/flashcards"] },
  { href: "/library",  label: "Library",  icon: "library",  match: ["/library", "/vocab", "/reader", "/grammar", "/guide"] },
  { href: "/me",       label: "Me",       icon: "me",       match: ["/me", "/auth"] },
];

/** Routes that are study screens: no app navigation. /review keeps the nav. */
export function isStudyRoute(pathname: string): boolean {
  return /^\/course\/\d+\/lesson\//.test(pathname)
    || ["/writing", "/listening", "/shadowing"].some((p) => pathname === p || pathname.startsWith(p + "/"));
}

function isActive(pathname: string, match: string[]): boolean {
  return match.some((prefix) =>
    prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(prefix + "/"),
  );
}

function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "learn":
      return <svg {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /></svg>;
    case "lessons":
      return <svg {...p}><path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5z" /><path d="M12 6v14" /></svg>;
    case "practice":
      return <svg {...p}><rect x="4" y="5" width="13" height="16" rx="2" /><path d="M8 3h11a1 1 0 0 1 1 1v14" /></svg>;
    case "library":
      return <svg {...p}><rect x="4" y="4" width="7" height="16" rx="1.5" /><rect x="13" y="4" width="7" height="16" rx="1.5" /></svg>;
    case "me":
      return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
  }
}

function Logo() {
  return (
    <Link href="/" className="flex flex-none items-center gap-2.5" aria-label="汉语学习 home">
      <span lang="zh-CN" className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-lime font-logo text-[22px] text-on-color">汉</span>
      <span lang="zh-CN" className="font-logo text-[20px] text-ink">汉语学习</span>
    </Link>
  );
}

function LevelPicker() {
  const level = useLearnLevel();
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Course level</span>
      <select
        value={level}
        onChange={(e) => setLearnLevel(Number(e.target.value) as HSKLevel)}
        className="min-h-[44px] appearance-none rounded-full border-2 border-lilac bg-paper pl-4 pr-9 text-[15px] font-bold text-ink"
      >
        {COURSE_LEVELS.map((l) => <option key={l} value={l}>HSK {l}</option>)}
      </select>
      <svg className="pointer-events-none absolute right-3" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </label>
  );
}

export default function Navigation() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const dash = useDashboard();
  const onLearn = pathname === "/";

  // iOS Safari only shows :active (press feedback, globals.css) when the
  // page listens for touchstart.
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  // Lessons and drills show only close + progress (their own StudyTopBar).
  if (isStudyRoute(pathname)) return null;
  // Sign in: the logo only.
  if (pathname === "/auth") {
    return (
      <header className="sticky top-0 z-50 bg-paper">
        <div className="mx-auto flex h-[60px] w-full items-center px-4 sm:px-6 md:h-[72px]"><Logo /></div>
      </header>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-50 bg-paper">
        <div className="mx-auto flex h-[60px] md:h-[72px] w-full items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {links.map((link) => {
              const active = isActive(pathname, link.match);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center rounded-full px-[18px] text-[16px] font-semibold ${active ? "bg-ink text-on-color" : "text-ink-soft hover:text-ink"}`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            {dash && <Streak days={dash.streak} />}
            {dash && <span className="md:hidden"><GoalRing done={dash.reviews_today} goal={DAILY_GOAL} /></span>}
            {onLearn && <LevelPicker />}
            {!user && !loading && (
              <Link href="/auth" className="hidden min-h-[44px] items-center rounded-full bg-lilac md:flex px-5 text-[15px] font-bold text-on-color hover:bg-lilac-hover">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-line bg-surface md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {links.map((link) => {
          const active = isActive(pathname, link.match);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-[68px] flex-col items-center justify-center gap-1 text-[12px] ${active ? "font-bold text-lime" : "font-semibold text-ink-soft"}`}
            >
              <Icon name={link.icon} />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
