"use client";

// Four tabs: Learn (home + course), Practice, Library, Me. Phones get a fixed
// bottom tab bar (icons + labels) under a slim top bar with the logo; from md
// up the tabs sit in the top bar. Each tool keeps its own URL; `match` lists
// the route prefixes that light up a tab.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";

type IconName = "learn" | "practice" | "library" | "me";

const links: { href: string; label: string; icon: IconName; match: string[] }[] = [
  { href: "/",         label: "Learn",    icon: "learn",    match: ["/", "/course", "/workbook"] },
  { href: "/practice", label: "Practice", icon: "practice", match: ["/practice", "/review", "/writing", "/listening", "/shadowing", "/flashcards"] },
  { href: "/library",  label: "Library",  icon: "library",  match: ["/library", "/vocab", "/reader", "/grammar", "/guide"] },
  { href: "/me",       label: "Me",       icon: "me",       match: ["/me", "/auth"] },
];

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
    case "practice":
      return <svg {...p}><rect x="4" y="5" width="13" height="16" rx="2" /><path d="M8 3h11a1 1 0 0 1 1 1v14" /></svg>;
    case "library":
      return <svg {...p}><path d="M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 1-2-2z" /><path d="M20 5a2 2 0 0 0-2-2h-5v18h5a2 2 0 0 0 2-2z" /></svg>;
    case "me":
      return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
  }
}

export default function Navigation() {
  const pathname = usePathname();
  const { user } = useAuth();

  // iOS Safari only shows :active (button press feedback, globals.css) when
  // the page listens for touchstart.
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  return (
    <>
      {/* Top bar: logo everywhere, tabs from md up */}
      <nav className="sticky top-0" style={{ background: "var(--paper-3)", borderBottom: "1px solid var(--paper-edge)", zIndex: 50 }}>
        <div className="mx-auto px-4 sm:px-6 flex items-center justify-between h-14" style={{ maxWidth: "1100px" }}>
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="flex items-center justify-center rounded-lg" style={{ width: 32, height: 32, background: "var(--seal)", color: "var(--paper-3)", fontFamily: "var(--font-ma-shan-zheng), serif", fontSize: 20 }}>汉</span>
            <span className="text-lg" style={{ fontFamily: "var(--font-ma-shan-zheng), serif", color: "var(--ink)" }}>汉语学习</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {links.map((link) => {
              const active = isActive(pathname, link.match);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className="flex items-center gap-2 px-4 rounded-xl"
                  style={{
                    minHeight: 40,
                    fontFamily: "var(--font-raleway), Verdana, sans-serif",
                    fontWeight: 600,
                    fontSize: "1.05rem",
                    background: active ? "var(--seal-tint)" : "transparent",
                    color: active ? "var(--seal)" : "var(--ink-soft)",
                  }}
                >
                  <Icon name={link.icon} size={20} />
                  {link.icon === "me" && !user ? "Sign in" : link.label}
                </Link>
              );
            })}
          </div>

          {/* Phones: account shortcut in the top bar when signed out */}
          {!user && (
            <Link href="/auth" className="md:hidden text-sm px-3 rounded-lg flex items-center" style={{ minHeight: 36, color: "var(--seal)", border: "1.5px solid var(--seal)", fontFamily: "var(--font-raleway), Verdana, sans-serif", fontWeight: 600 }}>
              Sign in
            </Link>
          )}
        </div>
      </nav>

      {/* Bottom tab bar (< md) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 grid grid-cols-4"
        style={{ background: "var(--paper-3)", borderTop: "1px solid var(--paper-edge)", zIndex: 50, paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Main"
      >
        {links.map((link) => {
          const active = isActive(pathname, link.match);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className="flex flex-col items-center justify-center gap-0.5"
              style={{ minHeight: 60, color: active ? "var(--seal)" : "var(--ink-soft)", fontWeight: active ? 600 : 400 }}
            >
              <Icon name={link.icon} />
              <span style={{ fontSize: 11, fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
