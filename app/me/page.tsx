"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import BoxStrip from "@/components/BoxStrip";
import { STUDY_LEVELS } from "@/lib/leitner-rules";

// ─── Types matching /api/dashboard ───────────────────────────────────────────

interface TypeStats {
  due_now: number;
  new_total: number;
  boxes: number[];      // boxes 1–5
  total: number;
  reviewed_today: number;
}
interface CoverageBlock { mature: number; studied: number; total: number; pct: number; }
interface WeakestWord {
  word_id: number;
  simplified: string;
  pinyin: string;
  hsk2_level: number | null;
  lapses: number;
  card_type: string;
}
interface DashboardData {
  recognition: TypeStats;
  listening: TypeStats;
  writing: TypeStats;
  streak: number;
  reviews_today: number;
  coverage: Record<string, CoverageBlock>;
  weakest: WeakestWord[];
}

export default function MePage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    setFetching(true);
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setData(json))
      .finally(() => setFetching(false));
  }, [user, loading]);

  const totalDue = (data?.recognition.due_now ?? 0) + (data?.listening.due_now ?? 0);

  async function signOut() {
    await logout();
    router.push("/");
  }

  return (
    <div className="max-w-2xl mx-auto space-y-7 animate-fade-up">
      <h1 className="text-3xl" style={{ fontFamily: "var(--font-orelega), Rockwell, serif", fontWeight: 600, color: "var(--ink)" }}>Me</h1>

      {/* Account */}
      <div className="rounded-2xl p-5 flex flex-wrap items-center gap-4" style={{ background: "var(--paper-3)", border: "1px solid var(--paper-edge)" }}>
        <div className="flex-1 min-w-0">
          {user ? (
            <>
              <div className="text-xs uppercase tracking-widest" style={{ color: "var(--ink-soft)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>Signed in as</div>
              <div className="truncate" style={{ color: "var(--ink)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }} title={user.email}>{user.email}</div>
            </>
          ) : !loading && (
            <div style={{ color: "var(--ink)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>Sign in to save your progress, streak and decks.</div>
          )}
        </div>
        {user ? (
          <button onClick={() => void signOut()} className="px-4 rounded-xl text-sm" style={{ minHeight: 44, border: "1.5px solid var(--wave)", color: "var(--wave)", background: "transparent", fontFamily: "var(--font-raleway), Verdana, sans-serif", fontWeight: 600 }}>
            Sign out
          </button>
        ) : !loading && (
          <Link href="/auth" className="px-5 rounded-xl text-sm flex items-center" style={{ minHeight: 44, background: "var(--seal)", color: "var(--paper-3)", fontFamily: "var(--font-raleway), Verdana, sans-serif", fontWeight: 600 }}>
            Sign in
          </Link>
        )}
      </div>

      {user && data && <SignedInStats data={data} fetching={fetching} totalDue={totalDue} />}
      {user && !data && fetching && (
        <div className="text-center text-xs" style={{ color: "var(--text-muted)" }}>Loading stats…</div>
      )}

      <Link href="/guide" className="flex items-center justify-between rounded-2xl px-5 py-4" style={{ background: "var(--paper-3)", border: "1px solid var(--paper-edge)" }}>
        <div>
          <div style={{ color: "var(--ink)", fontFamily: "var(--font-raleway), Verdana, sans-serif", fontWeight: 600, fontSize: "1.05rem" }}>How to use the app</div>
          <div className="text-xs" style={{ color: "var(--ink-soft)" }}>Stages, review, decks and the study pages</div>
        </div>
        <span style={{ color: "var(--seal)" }}>→</span>
      </Link>
    </div>
  );
}

// ─── Signed-in widgets ───────────────────────────────────────────────────────

function SignedInStats({ data, fetching, totalDue }: { data: DashboardData; fetching: boolean; totalDue: number }) {
  return (
    <div className="space-y-6">
      {/* Top stat strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link href="/review">
          <StatCard value={totalDue} label="Due Now" color="var(--accent-rose)" highlight={totalDue > 0} clickable />
        </Link>
        <StatCard value={data.reviews_today} label="Reviewed Today" color="var(--accent-gold)" />
        <StatCard
          value={data.recognition.boxes[4] + data.listening.boxes[4] + data.writing.boxes[4]}
          label="Mastered"
          color="var(--wave)"
        />
        <StatCard value={data.streak} label={`Day Streak${data.streak >= 7 ? " ✦" : ""}`} color="var(--wave)" />
      </div>

      {/* Due-now banner */}
      {totalDue > 0 && (
        <Link
          href="/review"
          className="flex items-center justify-between px-5 py-4 rounded-xl transition-all"
          style={{ background: "var(--wave-tint)", border: "1px solid var(--wave-line)" }}
        >
          <div>
            <div className="font-semibold" style={{ color: "var(--text-primary)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
              {totalDue} card{totalDue !== 1 ? "s" : ""} ready for review
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
              {data.recognition.due_now} recognition · {data.listening.due_now} listening
            </div>
          </div>
          <span style={{ color: "var(--accent-rose)", fontSize: "1.25rem" }}>→</span>
        </Link>
      )}

      {/* Per-type breakdown */}
      <Section title="How Well You Know Your Words">
        <div className="grid grid-cols-1 gap-3">
          <TypeBreakdownCard label="Recognition" stats={data.recognition} href="/review?type=recognition" />
          <TypeBreakdownCard label="Listening"   stats={data.listening}   href="/review?type=listening" />
          <TypeBreakdownCard label="Writing"     stats={data.writing}     href="/writing" />
        </div>
      </Section>

      {/* Coverage */}
      <Section title="Mastery">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STUDY_LEVELS.map((l) => data.coverage[`hsk${l}`] && (
            <CoverageCard key={l} level={l} block={data.coverage[`hsk${l}`]} />
          ))}
        </div>
      </Section>

      {/* Weakest words */}
      {data.weakest.length > 0 && (
        <Section title="Words to Watch">
          <div
            className="rounded-xl divide-y"
            style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)", borderColor: "var(--border-subtle)" }}
          >
            {data.weakest.map((w) => (
              <Link
                key={`${w.word_id}-${w.card_type}`}
                href={`/vocab/${encodeURIComponent(w.simplified)}`}
                className="flex items-center justify-between px-4 py-3"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-hanzi text-lg" style={{ color: "var(--text-primary)" }}>{w.simplified}</span>
                  <span className="font-pinyin text-sm truncate" style={{ color: "var(--text-muted)" }}>{w.pinyin}</span>
                </div>
                <div className="flex items-center gap-3 text-xs shrink-0">
                  <span className="badge-gold" style={{ background: "transparent", borderColor: "var(--accent-rose)", color: "var(--accent-rose)" }}>
                    {w.lapses}× lapsed
                  </span>
                  <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
                    {w.card_type === "listening" ? "听" : "识"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {fetching && (
        <div className="text-center text-xs" style={{ color: "var(--text-muted)" }}>Refreshing…</div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <div className="flex-1 h-px" style={{ background: "var(--border-subtle)" }} />
        <span className="text-xs tracking-widest uppercase" style={{ color: "var(--text-muted)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          {title}
        </span>
        <div className="flex-1 h-px" style={{ background: "var(--border-subtle)" }} />
      </div>
      {children}
    </div>
  );
}

function StatCard({ value, label, color, clickable, highlight }: {
  value: number; label: string; color: string; clickable?: boolean; highlight?: boolean;
}) {
  return (
    <div
      className="rounded-xl p-4 transition-all"
      style={{
        background: highlight ? "var(--wave-tint)" : "var(--bg-secondary)",
        border: highlight ? "1px solid var(--wave-line)" : "1px solid var(--border-subtle)",
        cursor: clickable ? "pointer" : "default",
      }}
    >
      <div className="text-2xl sm:text-3xl font-bold mb-1" style={{ color, fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>{value}</div>
      <div className="text-xs" style={{ color: "var(--text-muted)" }}>{label}</div>
    </div>
  );
}

function TypeBreakdownCard({ label, stats, href }: { label: string; stats: TypeStats; href: string }) {
  return (
    <Link
      href={href}
      className="block rounded-xl p-4"
      style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}
    >
      <div className="flex items-baseline justify-between mb-3">
        <span className="text-sm" style={{ color: "var(--accent-gold)", fontFamily: "var(--font-raleway), Verdana, sans-serif", letterSpacing: "0.05em" }}>
          {label}
        </span>
        <span className="text-xs" style={{ color: stats.due_now > 0 ? "var(--accent-rose)" : "var(--text-muted)" }}>
          {stats.due_now} due · {stats.total} total
        </span>
      </div>
      <BoxStrip boxes={stats.boxes} newCount={stats.new_total} />
    </Link>
  );
}

function CoverageCard({ level, block }: { level: number; block: CoverageBlock }) {
  return (
    <div className="rounded-xl p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)" }}>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-sm font-semibold" style={{ color: "var(--text-primary)", fontFamily: "var(--font-raleway), Verdana, sans-serif" }}>
          HSK {level}
        </span>
        <span className="text-sm font-bold" style={{ color: "var(--accent-gold)" }}>{block.pct}%</span>
      </div>
      <div className="progress-ink mb-2">
        <div className="progress-ink-fill" style={{ width: `${block.pct}%` }} />
      </div>
      <div className="text-xs" style={{ color: "var(--text-muted)" }}>
        {block.mature} mastered · {block.studied} studied · {block.total} total
      </div>
    </div>
  );
}

