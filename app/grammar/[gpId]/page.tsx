import { notFound } from "next/navigation";
import { getGrammarPoint, pickScrambleExample } from "@/lib/grammar";
import { segmentTokens } from "@/lib/segment";
import SentenceScramble from "@/components/SentenceScramble";
import { Arrow } from "@/components/ui";
import { BackLink } from "@/components/BackLink";

export const dynamic = "force-dynamic";

export default async function GrammarDetailPage({
  params,
}: {
  params: Promise<{ gpId: string }>;
}) {
  const { gpId } = await params;
  const decoded = decodeURIComponent(gpId);
  const detail = getGrammarPoint(decoded);
  if (!detail) notFound();
  const { point } = detail;

  // Pick one example and pre-segment server-side for the scramble.
  const example = pickScrambleExample(point);
  const scrambleTokens = example ? await segmentTokens(example.hanzi) : [];
  const scrambleViable = scrambleTokens.length >= 2 && scrambleTokens.length <= 10;

  return (
    <div className="mx-auto w-full space-y-8 animate-fade-up">
      <div>
        <BackLink fallback="/grammar" className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-bold text-ink-soft hover:text-ink">
          <span className="rotate-180"><Arrow size={16} /></span> Back
        </BackLink>
        <div className="mt-2 rounded-card bg-lilac p-6 text-on-color sm:p-8">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-paper px-3 py-1 text-[13px] font-bold text-ink">HSK {detail.level}</span>
            <span className="rounded-full bg-white px-3 py-1 text-[13px] font-bold text-on-color">Lesson {detail.lessonNumber}</span>
          </div>
          <h1 lang="zh-CN" className="mt-3 break-words font-hanzi text-[30px] font-bold leading-tight sm:text-[40px]">
            {point.title.hanzi}
          </h1>
          <p className="mt-1 font-display text-[20px]">{point.title.english}</p>
        </div>
      </div>

      {/* Pattern table */}
      {point.patternTable && point.patternTable.columns.length > 0 && (
        <section>
          <SectionHeader chinese="结构" english="Pattern" />
          <div className="overflow-x-auto rounded-tile bg-surface">
            <table className="w-full text-[15px]">
              <thead>
                <tr>
                  {point.patternTable.columns.map((c, i) => (
                    <th key={i} className="border-b-2 border-line px-4 py-3 text-left font-bold text-lilac">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {point.patternTable.rows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} lang="zh-CN" className="border-b border-line px-4 py-3 font-hanzi text-ink">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Explanation */}
      <section>
        <SectionHeader chinese="解释" english="Explanation" />
        <div className="space-y-2 rounded-tile bg-surface p-5">
          <p lang="zh-CN" className="font-hanzi text-[17px] text-ink">{point.explanation.hanzi}</p>
          <p className="text-[15px] text-ink-soft">{point.explanation.english}</p>
        </div>
      </section>

      {/* Examples */}
      {point.examples && point.examples.length > 0 && (
        <section>
          <SectionHeader chinese="例句" english="Examples" />
          <ul className="space-y-3">
            {point.examples.map((e, i) => (
              <li key={i} className="space-y-1 rounded-tile bg-surface p-4">
                <p lang="zh-CN" className="break-words font-hanzi text-[19px] text-ink">{e.hanzi}</p>
                <p className="break-words font-pinyin text-[15px] font-semibold text-lilac">{e.pinyin}</p>
                {e.english && <p className="text-[15px] text-ink-soft">{e.english}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Sentence scramble */}
      {scrambleViable && example && (
        <section>
          <SectionHeader chinese="练习" english="Practice" />
          <p className="mb-3 text-[15px] text-ink-soft">
            Tap chips to arrange them into a correct sentence. Translation: <em>{example.english ?? "—"}</em>
          </p>
          <SentenceScramble tokens={scrambleTokens} english={example.english} />
        </section>
      )}
    </div>
  );
}

function SectionHeader({ chinese, english }: { chinese: string; english: string }) {
  return (
    <h2 className="mb-3 flex items-baseline gap-3">
      <span lang="zh-CN" className="font-hanzi text-[22px] font-bold text-lime">{chinese}</span>
      <span className="font-display text-[22px] text-ink">{english}</span>
    </h2>
  );
}
