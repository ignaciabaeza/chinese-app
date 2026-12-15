// Neón base pieces: button, step progress, goal ring, mastery rings, the
// study top bar (close + progress + count), a segmented switch, and the
// empty / error / loading blocks. Solid colours only; text on a coloured
// fill is always --on-color (#222).

import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { BackLink } from "@/components/BackLink";

const TONES = {
  lilac: "bg-lilac text-on-color hover:bg-lilac-hover active:bg-lilac-deep",
  orange: "bg-orange text-on-color active:bg-orange-deep",
  lime: "bg-lime text-on-color active:bg-lime-deep",
  dark: "bg-paper text-ink active:bg-surface", // on coloured backgrounds
  quiet: "bg-surface text-ink active:bg-line", // on the dark background
} as const;
export type Tone = keyof typeof TONES;

const BASE = "inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-full px-7 text-[17px] font-bold transition-colors";

export function Button({
  tone = "lilac",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      type={type}
      className={`${BASE} disabled:bg-line disabled:text-ink-soft disabled:[filter:none] ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}

/** A link styled as a Button. */
export function ButtonLink({ href, tone = "lilac", className = "", children }: { href: string; tone?: Tone; className?: string; children: ReactNode }) {
  return <Link href={href} className={`${BASE} ${TONES[tone]} ${className}`}>{children}</Link>;
}

export function Arrow({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Steps of a lesson or drill. Past 10 steps it becomes a continuous bar. */
export function StepProgress({ step, total, fill = "bg-lime" }: { step: number; total: number; fill?: string }) {
  if (total > 10) {
    const pct = total > 0 ? Math.min(100, (step / total) * 100) : 0;
    return (
      <div className="h-2.5 flex-1 rounded-full bg-line" role="img" aria-label={`Step ${step} of ${total}`}>
        <div className={`h-2.5 rounded-full ${fill}`} style={{ width: `${pct}%` }} />
      </div>
    );
  }
  return (
    <div className="flex flex-1 gap-[5px]" role="img" aria-label={`Step ${step} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-2.5 flex-1 rounded-full ${i < step ? fill : "bg-line"}`} />
      ))}
    </div>
  );
}

/**
 * Top bar of a study screen: close (×), progress, and "n/total". Close goes
 * back to the previous page (closeHref when there is none). No app
 * navigation is shown on study screens. `onColor` = the screen has a
 * coloured background (review): dark close button and a white rail.
 */
export function StudyTopBar({ closeHref, step, total, fill = "bg-lime", onColor = false, onClose, title }: {
  closeHref?: string; step?: number; total?: number; fill?: string; onColor?: boolean; onClose?: () => void;
  /** Shown instead of the progress bar on screens before a session starts. */
  title?: string;
}) {
  const close = onColor ? "bg-paper text-ink" : "bg-ink text-on-color";
  const icon = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
  );
  const hasProgress = step != null && total != null && total > 0;
  return (
    <div className="flex min-h-[60px] items-center gap-3">
      {onClose
        ? <button onClick={onClose} aria-label="Close" className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${close}`}>{icon}</button>
        : <BackLink fallback={closeHref ?? "/"} aria-label="Close" className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${close}`}>{icon}</BackLink>}
      {hasProgress ? (
        <>
          {onColor ? (
            <div className="h-2.5 flex-1 rounded-full bg-white" role="img" aria-label={`${step} of ${total}`}>
              <div className="h-2.5 rounded-full bg-paper" style={{ width: `${Math.min(100, (step / total) * 100)}%` }} />
            </div>
          ) : (
            <StepProgress step={step} total={total} fill={fill} />
          )}
          <span className={`flex-none text-[15px] font-bold ${onColor ? "text-on-color" : "text-ink"}`}>{step}/{total}</span>
        </>
      ) : (
        title && <span className={`text-[17px] font-bold ${onColor ? "text-on-color" : "text-ink"}`}>{title}</span>
      )}
    </div>
  );
}

const SHELL_BG = {
  paper: "bg-paper",
  lilac: "bg-lilac",
  lime: "bg-lime",
  orange: "bg-orange",
} as const;

/**
 * Frame of a study screen (lesson, review, drills): the whole page takes the
 * screen's colour and the content is a centred column, 560 px (680 for review).
 * The navigation is hidden on these routes (Navigation / isStudyRoute).
 */
export function StudyShell({ bg = "paper", width = 560, children }: {
  bg?: keyof typeof SHELL_BG; width?: number; children: ReactNode;
}) {
  return (
    <>
      <div aria-hidden="true" className={`fixed inset-0 -z-10 ${SHELL_BG[bg]}`} />
      {/* Phones and tablets: a centred column `width` wide. Desktop (md+): the full screen width. */}
      <div
        className={`mx-auto -mt-3 w-full max-w-[var(--shell-w)] sm:-mt-5 md:max-w-none ${bg === "paper" ? "" : "text-on-color"}`}
        style={{ "--shell-w": `${width}px` } as CSSProperties}
      >
        {children}
      </div>
    </>
  );
}

/** Two or more options in a pill track (Dictation / Tones). */
export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1 rounded-full bg-surface p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`min-h-[44px] rounded-full text-[15px] font-bold ${active ? "bg-ink text-on-color" : "text-ink"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Daily goal. 44 px on phones, 104 px on desktop. */
export function GoalRing({ done, goal, size = 44 }: { done: number; goal: number; size?: number }) {
  const length = 2 * Math.PI * 18;
  const ratio = goal > 0 ? Math.min(done / goal, 1) : 0;
  return (
    <span className="relative inline-block flex-none" style={{ width: size, height: size }} role="img" aria-label={`Daily goal: ${done} of ${goal} reviews`}>
      <svg viewBox="0 0 44 44" width={size} height={size} aria-hidden="true" fill="none" strokeWidth={4}>
        <circle cx="22" cy="22" r="18" stroke="var(--paper-edge)" />
        {ratio > 0 && (
          <circle cx="22" cy="22" r="18" stroke="var(--seal)" strokeLinecap="round" strokeDasharray={`${length * ratio} ${length}`} transform="rotate(-90 22 22)" />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-bold" style={{ fontSize: size < 60 ? 10 : 22 }} aria-hidden="true">
        {done}/{goal}
      </span>
    </span>
  );
}

export const RING_COLORS = ["var(--lime)", "var(--wave)", "var(--seal)"];
const RING_R = [82, 60, 38];

/** Mastery per level, outside in. Shows up to three levels; the rest go in the list. */
export function MasteryRings({ levels }: { levels: { name: string; percent: number }[] }) {
  const shown = levels.slice(0, RING_R.length);
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={shown.map((l) => `${l.name} ${l.percent}%`).join(", ")} fill="none" strokeWidth={17}>
      {shown.map((level, i) => {
        const r = RING_R[i];
        const length = 2 * Math.PI * r;
        return (
          <g key={level.name}>
            <circle cx="100" cy="100" r={r} stroke="var(--paper-edge)" />
            {level.percent > 0 && (
              <circle cx="100" cy="100" r={r} stroke={RING_COLORS[i]} strokeLinecap="round" strokeDasharray={`${(length * level.percent) / 100} ${length}`} transform="rotate(-90 100 100)" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Small flame + streak count, orange. */
export function Streak({ days }: { days: number }) {
  return (
    <span className="flex items-center gap-1 text-[17px] font-bold text-orange" aria-label={`${days} day streak`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 2 2 2.5 2C11 7 11 5 12 3z" /></svg>
      {days}
    </span>
  );
}

export function CheckIcon({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>;
}
export function CrossIcon({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;
}

// ─── Empty / error / loading ────────────────────────────────────────────────
// Illustrations are imported lazily by the caller (they're big SVGs); these
// blocks take the picture as a prop.

/** Nothing to do (lime): "All caught up". */
export function EmptyState({ title, text, picture, action }: {
  title: string; text: string; picture?: ReactNode; action?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-5 overflow-hidden rounded-card bg-lime p-6 text-on-color">
      {picture && <div className="w-[96px] flex-none sm:w-[130px]">{picture}</div>}
      <div className="min-w-0">
        <h2 className="font-display text-[24px] leading-tight">{title}</h2>
        <p className="mt-1 text-[15px] font-semibold">{text}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}

/** Something failed (light panel) with a retry. */
export function ErrorState({ title, text, picture, onRetry }: {
  title: string; text: string; picture?: ReactNode; onRetry?: () => void;
}) {
  return (
    <div role="alert" className="flex items-center gap-5 overflow-hidden rounded-card bg-ink p-6 text-on-color">
      {picture && <div className="w-[96px] flex-none sm:w-[120px]">{picture}</div>}
      <div className="min-w-0">
        <h2 className="font-display text-[24px] leading-tight">{title}</h2>
        <p className="mt-1 text-[15px] font-semibold">{text}</p>
        {onRetry && <Button tone="dark" onClick={onRetry} className="mt-4 !min-h-[48px]">Try again</Button>}
      </div>
    </div>
  );
}

/** Loading placeholder: grey bars in a surface card. */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <div className="space-y-3 rounded-card bg-surface p-6" aria-busy="true" aria-label="Loading">
      <div className="skeleton-bar h-4 w-2/5 rounded-full" />
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={`skeleton-bar h-10 rounded-full ${i % 2 ? "w-full" : "w-3/4"}`} />
      ))}
    </div>
  );
}
