"use client";

// Me: account (orange hero with the waving student), four stat tiles,
// mastery rings (first three levels drawn; every level listed), the
// per-type stage breakdown, words to watch, and the guide.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import BoxStrip from "@/components/BoxStrip";
import { WaveIllustration } from "@/components/Illustrations";
import { Arrow, Button, ButtonLink, MasteryRings, RING_COLORS } from "@/components/ui";
import type { DashboardData, TypeStats } from "@/lib/dashboard";
import { STUDY_LEVELS } from "@/lib/leitner-rules";
import { useDashboard } from "@/lib/use-dashboard";

export default function MePage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const data = useDashboard();

  async function signOut() {
    await logout();
    router.push("/");
  }

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-3 md:gap-6">
      <section className="grid items-end overflow-hidden rounded-card bg-orange text-on-color md:grid-cols-2 md:rounded-hero">
        <div className="flex flex-col gap-3 p-[18px] pb-0 md:gap-5 md:self-center md:p-10">
          <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">Me</h1>
          {user ? (
            <>
              <p className="truncate text-[16px] font-semibold md:text-[20px]" title={user.email}>{user.email}</p>
              <div><Button tone="dark" className="!min-h-[48px] !px-5 !text-[16px]" onClick={() => void signOut()}>Sign out</Button></div>
            </>
          ) : !loading && (
            <>
              <p className="text-[16px] font-semibold md:text-[20px]">Sign in to save your progress, streak and decks.</p>
              <div><ButtonLink href="/auth" tone="dark" className="!min-h-[48px] !px-5 !text-[16px]">Sign in <Arrow /></ButtonLink></div>
            </>
          )}
        </div>
        <div className="ml-auto -mt-16 w-[200px] md:mt-0 md:w-[320px] md:justify-self-center">
          <WaveIllustration label="" />
        </div>
      </section>

      {user && !data && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4" aria-label="Loading stats">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[80px] !rounded-tile md:h-[92px]" />)}
        </div>
      )}
      {user && data && <Stats data={data} />}

      <Link href="/guide" className="flex min-h-[60px] items-center justify-between gap-3 rounded-tile bg-surface px-5 py-4 hover:bg-line">
        <span>
          <span className="block font-display text-[20px]">How to use the app</span>
          <span className="block text-[14px] text-ink-soft">Stages, review, decks and the study pages</span>
        </span>
        <Arrow />
      </Link>
    </div>
  );
}

function Stats({ data }: { data: DashboardData }) {
  const due = data.recognition.due_now + data.listening.due_now;
  const mastered = data.recognition.boxes[4] + data.listening.boxes[4] + data.writing.boxes[4];
  const levels = STUDY_LEVELS
    .map((l) => ({ level: l, block: data.coverage[`hsk${l}`] }))
    .filter((x) => x.block && x.block.total > 0);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatTile value={due} label="Due now" bg="bg-lilac" href="/review" />
        <StatTile value={data.reviews_today} label="Reviewed today" bg="bg-ink" />
        <StatTile value={mastered} label="Mastered" bg="bg-ink" />
        <StatTile value={data.streak} label="Day streak" bg="bg-lime" />
      </div>

      {levels.length > 0 && (
        <section className="grid items-center gap-6 rounded-card bg-surface p-[18px] md:grid-cols-[1fr_auto_1fr] md:gap-10 md:rounded-hero md:p-10" aria-labelledby="mastery">
          <h2 id="mastery" className="font-display text-[22px] md:text-[34px]">Mastery</h2>
          <div className="grid grid-cols-[minmax(0,150px)_1fr] items-center gap-5 md:contents">
            <div className="w-full max-w-[150px] md:w-[200px] md:max-w-none">
              <MasteryRings levels={levels.map((x) => ({ name: `HSK ${x.level}`, percent: x.block.pct }))} />
            </div>
            <ul className="flex flex-col gap-3">
              {levels.map((x, i) => (
                <li key={x.level} className="flex gap-2.5">
                  <span className="mt-[5px] h-3.5 w-3.5 flex-none rounded-[4px]" style={{ background: RING_COLORS[i] ?? "var(--paper-edge)" }} aria-hidden="true" />
                  <span>
                    <span className="block text-[16px] font-bold">HSK {x.level} · {x.block.pct}%</span>
                    <span className="block text-[13px] text-ink-soft">{x.block.mature} of {x.block.total} mastered · {x.block.studied} studied</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3 rounded-card bg-surface p-[18px] md:p-8" aria-labelledby="stages">
        <h2 id="stages" className="font-display text-[22px] md:text-[28px]">How well you know your words</h2>
        <TypeRow label="Recognition" stats={data.recognition} href="/review?type=recognition" />
        <TypeRow label="Listening" stats={data.listening} href="/review?type=listening" />
        <TypeRow label="Writing" stats={data.writing} href="/writing" />
      </section>

      {data.weakest.length > 0 && (
        <section className="flex flex-col gap-2 rounded-card bg-surface p-[18px] md:p-8" aria-labelledby="watch">
          <h2 id="watch" className="font-display text-[22px] md:text-[28px]">Words to watch</h2>
          <ul className="divide-y divide-line">
            {data.weakest.map((w) => (
              <li key={`${w.word_id}-${w.card_type}`}>
                <Link href={`/vocab/${encodeURIComponent(w.simplified)}`} className="flex min-h-[56px] items-center justify-between gap-3 py-2">
                  <span className="flex min-w-0 items-baseline gap-3">
                    <span lang="zh-CN" className="font-hanzi text-[24px] font-bold">{w.simplified}</span>
                    <span className="truncate font-pinyin text-[15px] text-lilac">{w.pinyin}</span>
                  </span>
                  <span className="flex flex-none items-center gap-2 text-[13px] font-bold text-orange">
                    {w.lapses}× missed · {w.card_type === "listening" ? "listening" : "recognition"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function StatTile({ value, label, bg, href }: { value: number; label: string; bg: string; href?: string }) {
  const body = (
    <>
      <span className="block font-display text-[30px] leading-none md:text-[40px]">{value}</span>
      <span className="mt-2 block text-[14px] font-semibold">{label}</span>
    </>
  );
  const cls = `block rounded-tile px-4 py-4 text-on-color md:px-5 ${bg}`;
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

function TypeRow({ label, stats, href }: { label: string; stats: TypeStats; href: string }) {
  return (
    <Link href={href} className="block rounded-tile bg-paper p-4 hover:bg-line">
      <span className="mb-3 flex items-baseline justify-between gap-2">
        <span className="text-[16px] font-bold">{label}</span>
        <span className={`text-[13px] font-semibold ${stats.due_now > 0 ? "text-orange" : "text-ink-soft"}`}>{stats.due_now} due · {stats.total} total</span>
      </span>
      <BoxStrip boxes={stats.boxes} newCount={stats.new_total} />
    </Link>
  );
}
