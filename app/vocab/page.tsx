import Link from "next/link";
import { Arrow } from "@/components/ui";
import { searchWords, getLevelCounts, parseLevelFilter, type LevelFilter } from "@/lib/vocab";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const MAX_PAGE = 1000;

export default async function VocabPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; level?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? "";
  // Unknown values (stale links, scanners) fall back to defaults instead of
  // reaching SQL as NaN / astronomically large offsets.
  const level = parseLevelFilter(sp.level);
  const page = Math.min(MAX_PAGE, Math.max(1, parseInt(sp.page ?? "1", 10) || 1));
  const offset = (page - 1) * PAGE_SIZE;

  const [{ rows, total }, levelCounts] = await Promise.all([
    searchWords({ query, level, limit: PAGE_SIZE, offset }),
    getLevelCounts(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-[1200px] space-y-5 animate-fade-up">
      <div>
        <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">Dictionary</h1>
        <p className="mt-1 text-[16px] text-ink-soft md:mt-3 md:text-[18px]">
          {total.toLocaleString()} {query || level !== "all" ? "matching" : "total"} words
        </p>
      </div>

      <form className="space-y-3" action="/vocab" method="get" role="search">
        <div className="relative">
          <label htmlFor="vocab-search" className="sr-only">Search the dictionary</label>
          <svg className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-ink-soft" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <input
            id="vocab-search"
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search hanzi, pinyin, or English…"
            className="min-h-[56px] w-full rounded-full border-2 border-line bg-surface pl-14 pr-5 text-[16px] text-ink focus:border-lilac"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LevelButton current={level} value="all" label="All" />
          <span className="ml-1 text-[14px] font-bold text-ink-soft">HSK 2.0</span>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <LevelButton
              key={`h2-${n}`}
              current={level}
              value={`hsk2-${n}` as LevelFilter}
              label={`${n}`}
              count={levelCounts.hsk2[n]}
            />
          ))}
          <span className="ml-1 text-[14px] font-bold text-ink-soft">HSK 3.0</span>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <LevelButton
              key={`h3-${n}`}
              current={level}
              value={`hsk3-${n}` as LevelFilter}
              label={`${n}`}
              count={levelCounts.hsk3[n]}
            />
          ))}
        </div>

        {/* preserve filters across the search submit */}
        {level !== "all" && <input type="hidden" name="level" value={level} />}

        <noscript>
          <button type="submit" className="min-h-[44px] rounded-full bg-lilac px-5 text-[15px] font-bold text-on-color">
            Search
          </button>
        </noscript>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-card bg-surface p-8 text-center">
          <p className="text-[16px] font-semibold text-ink-soft">
            No words match this filter.{" "}
            {query && <Link href="/vocab" className="inline-flex min-h-[44px] items-center font-bold text-lilac underline underline-offset-4">Clear search</Link>}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((w) => (
            <Link
              key={w.id}
              href={`/vocab/${encodeURIComponent(w.simplified)}`}
              className="flex items-start gap-4 rounded-tile bg-surface p-4 transition-colors hover:bg-line"
            >
              <span lang="zh-CN" className="min-w-[3rem] shrink-0 break-all font-hanzi text-[28px] font-bold leading-tight text-ink">
                {w.simplified}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-pinyin text-[16px] font-semibold text-lilac">{w.pinyin}</span>
                  {w.hsk2_level != null && (
                    <span className="rounded-full bg-lime px-2.5 py-0.5 text-[12px] font-bold text-on-color">HSK {w.hsk2_level}</span>
                  )}
                  {w.hsk2_level == null && w.hsk3_level != null && (
                    <span className="rounded-full bg-orange px-2.5 py-0.5 text-[12px] font-bold text-on-color">HSK3.0 {w.hsk3_level}</span>
                  )}
                  {w.pos.length > 0 && (
                    <span className="text-[13px] text-ink-soft">{w.pos.slice(0, 2).join(", ")}</span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 break-words text-[15px] text-ink">
                  {w.meanings.slice(0, 3).join("; ")}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[15px]">
          <span className="font-semibold text-ink-soft">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={buildHref({ q: query, level, page: page - 1 })}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-surface px-5 font-bold text-ink hover:bg-line"
              >
                <span className="rotate-180"><Arrow size={16} /></span> Prev
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildHref({ q: query, level, page: page + 1 })}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-lilac px-5 font-bold text-on-color hover:bg-lilac-hover"
              >
                Next <Arrow size={16} />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function LevelButton({
  current,
  value,
  label,
  count,
}: {
  current: LevelFilter;
  value: LevelFilter;
  label: string;
  count?: number;
}) {
  const active = current === value;
  return (
    <Link
      href={value === "all" ? "/vocab" : `/vocab?level=${value}`}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full px-3.5 text-[14px] font-bold transition-colors ${active ? "bg-lime text-on-color" : "bg-surface text-ink hover:bg-line"}`}
    >
      {label}
      {count != null && (
        <span className={`font-medium ${active ? "" : "text-ink-soft"}`}>({count})</span>
      )}
    </Link>
  );
}
function buildHref(params: { q?: string; level?: string; page?: number }): string {
  const u = new URLSearchParams();
  if (params.q) u.set("q", params.q);
  if (params.level && params.level !== "all") u.set("level", params.level);
  if (params.page && params.page > 1) u.set("page", String(params.page));
  const qs = u.toString();
  return qs ? `/vocab?${qs}` : "/vocab";
}
