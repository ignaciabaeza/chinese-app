// Shared pieces of the study screens (review, writing): the signed-out card,
// a one-line notice with an icon, and the lime "session finished" screen.

import type { ReactNode } from "react";
import { WaveIllustration } from "@/components/Illustrations";
import { Arrow, ButtonLink, CheckIcon, CrossIcon, StudyShell, StudyTopBar } from "@/components/ui";

export function SignedOutStudy({ title, text, closeHref = "/practice", width = 560, illustration }: {
  title: string; text: string; closeHref?: string; width?: number; illustration: ReactNode;
}) {
  return (
    <StudyShell width={width}>
      <StudyTopBar closeHref={closeHref} title={title} />
      <div className="mt-6 overflow-hidden rounded-card bg-lilac text-on-color">
        <div className="p-6 sm:p-8">
          <h1 className="font-display text-[32px] leading-tight">{title}</h1>
          <p className="mt-2 text-[16px] font-semibold">{text}</p>
          <ButtonLink href="/auth" tone="dark" className="mt-5">Sign in <Arrow /></ButtonLink>
        </div>
        <div className="mx-auto w-[220px]">{illustration}</div>
      </div>
    </StudyShell>
  );
}

/** One line with an icon: errors get a cross, good news a check (never colour alone). */
export function Notice({ kind, children, onColor = false }: { kind: "error" | "ok"; children: ReactNode; onColor?: boolean }) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`flex items-center gap-2 rounded-tile px-4 py-3 text-[15px] font-semibold ${onColor ? "bg-paper text-ink" : "bg-surface text-ink"}`}
    >
      <span className={`flex-none ${kind === "error" ? "text-orange" : "text-lime"}`}>{kind === "error" ? <CrossIcon /> : <CheckIcon />}</span>
      <span>{children}</span>
    </div>
  );
}

/** End of a session: 好!, the count, Know it / Don't know tiles. */
export function SessionFinished({ known, missed, unit = "card", onAgain, width = 560 }: {
  known: number; missed: number; unit?: string; onAgain: () => void; width?: number;
}) {
  const total = known + missed;
  return (
    <StudyShell bg="lime" width={width}>
      <div className="flex min-h-[calc(100svh-64px)] flex-col pb-4 pt-6">
        <h1>
          <span lang="zh-CN" className="block font-hanzi text-[72px] font-bold leading-none">好!</span>
          <span className="mt-2 block font-display text-[32px] leading-tight">{total} {unit}{total === 1 ? "" : "s"} done</span>
        </h1>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-tile bg-white p-5">
            <p className="font-display text-[34px] leading-none">{known}</p>
            <p className="mt-2 text-[15px] font-semibold">Know it</p>
          </div>
          <div className="rounded-tile bg-orange p-5">
            <p className="font-display text-[34px] leading-none">{missed}</p>
            <p className="mt-2 text-[15px] font-semibold">Don&apos;t know</p>
          </div>
        </div>
        <div className="mt-auto">
          <div className="mx-auto w-full max-w-[340px] border-b-[3px] border-on-color pt-6"><WaveIllustration label="" /></div>
          <div className="mt-5 grid gap-3">
            <ButtonLink href="/" tone="dark" className="w-full !text-lime">Back to Learn <Arrow /></ButtonLink>
            <button onClick={onAgain} className="min-h-[44px] text-[15px] font-bold underline underline-offset-4">Check the queue again</button>
          </div>
        </div>
      </div>
    </StudyShell>
  );
}
