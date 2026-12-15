import { notFound } from "next/navigation";
import { getWordBySimplified, getSentencesForWord, getCharacters } from "@/lib/vocab";
import HanziAnimation from "@/components/HanziAnimation";
import AudioButton from "@/components/AudioButton";
import { Arrow } from "@/components/ui";
import { BackLink } from "@/components/BackLink";

export const dynamic = "force-dynamic";

export default async function WordDetailPage({
  params,
}: {
  params: Promise<{ word: string }>;
}) {
  const { word: urlWord } = await params;
  const simplified = decodeURIComponent(urlWord);

  const word = await getWordBySimplified(simplified);
  if (!word) notFound();

  const chars = Array.from(simplified).filter((c) => /\p{Script=Han}/u.test(c));
  const [sentences, charMap] = await Promise.all([
    getSentencesForWord(word.id, 15),
    getCharacters(chars),
  ]);

  const chip = "rounded-full px-3 py-1 text-[13px] font-bold";
  return (
    <div className="mx-auto w-full space-y-8 animate-fade-up">
      <BackLink fallback="/vocab" className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-bold text-ink-soft hover:text-ink">
        <span className="rotate-180"><Arrow size={16} /></span> Back
      </BackLink>

      {/* hero */}
      <div className="rounded-card bg-lime p-6 text-on-color sm:p-8">
        <div lang="zh-CN" className="break-all font-hanzi font-bold leading-none" style={{ fontSize: "clamp(4rem, 12vw, 6.5rem)" }}>
          {word.simplified}
        </div>
        {word.traditional && word.traditional !== word.simplified && (
          <p className="mt-2 text-[15px] font-semibold">
            繁體 <span lang="zh-CN" className="font-hanzi text-[19px] font-bold">{word.traditional}</span>
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p>
            <span className="font-pinyin text-[26px] font-semibold">{word.pinyin}</span>
            {word.pinyin_numbered && (
              <span className="ml-3 font-pinyin text-[15px] font-semibold">{word.pinyin_numbered}</span>
            )}
          </p>
          {word.audio_path && (
            <AudioButton src={word.audio_path} size="md" label={`Play ${word.simplified}`} />
          )}
        </div>
        <div className="flex flex-wrap gap-2 pt-3">
          {word.hsk2_level != null && <span className={`${chip} bg-paper text-ink`}>HSK {word.hsk2_level}</span>}
          {word.hsk3_level != null && <span className={`${chip} bg-orange text-on-color`}>HSK 3.0 · {word.hsk3_level}</span>}
          {word.frequency_rank && <span className={`${chip} bg-white text-on-color`}>freq #{word.frequency_rank.toLocaleString()}</span>}
          {word.pos.map((p) => (
            <span key={p} className={`${chip} bg-white text-on-color`}>{p}</span>
          ))}
        </div>
      </div>

      {/* meanings */}
      <section>
        <SectionHeader chinese="释义" english="Meanings" />
        <ol className="space-y-2">
          {word.meanings.map((m, i) => (
            <li key={i} className="flex gap-3 break-words text-[17px] text-ink">
              <span className="min-w-[1.25rem] font-display text-lilac">{i + 1}.</span>
              <span className="min-w-0">{m}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* character breakdown */}
      {chars.length > 0 && (
        <section>
          <SectionHeader chinese="汉字" english="Characters" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {chars.map((c, i) => {
              const info = charMap.get(c);
              return (
                <div key={`${c}-${i}`} className="flex gap-4 rounded-tile bg-surface p-4">
                  <HanziAnimation char={c} size={120} />
                  <div className="min-w-0 flex-1 space-y-1 text-[15px] text-ink-soft">
                    {info?.etymology?.pinyin && info.etymology.pinyin.length > 0 && (
                      <p className="font-pinyin font-semibold text-lilac">{info.etymology.pinyin.join(" / ")}</p>
                    )}
                    {info?.etymology?.definition && (
                      <p className="break-words text-ink">{info.etymology.definition}</p>
                    )}
                    {info?.radical && (
                      <p>
                        <span className="font-bold">radical:</span>{" "}
                        <span lang="zh-CN" className="font-hanzi text-[17px] text-ink">{info.radical}</span>
                      </p>
                    )}
                    {info?.decomposition && info.decomposition !== "？" && (
                      <p>
                        <span className="font-bold">decomp:</span>{" "}
                        <span lang="zh-CN" className="font-hanzi text-ink">{info.decomposition}</span>
                      </p>
                    )}
                    {!info && <p className="text-[14px]">No decomposition data (run db:build-vocab).</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* example sentences */}
      <section>
        <SectionHeader chinese="例句" english="Examples" />
        {sentences.length === 0 ? (
          <div className="rounded-tile bg-surface p-5 text-center">
            <p className="text-[15px] font-semibold text-ink-soft">
              No example sentences yet. Run <code className="text-lilac">npm run db:match-sentences</code> to populate from Tatoeba.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {sentences.map((s) => (
              <li key={s.id} className="space-y-1 rounded-tile bg-surface p-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p lang="zh-CN" className="break-words font-hanzi text-[19px] text-ink">
                      {highlightTarget(s.simplified, word.simplified)}
                    </p>
                    {s.pinyin && <p className="mt-1 break-words font-pinyin text-[15px] font-semibold text-lilac">{s.pinyin}</p>}
                    <p className="mt-1 break-words text-[15px] text-ink-soft">{s.english}</p>
                  </div>
                  {s.audio_path && <AudioButton src={s.audio_path} size="sm" label="Play sentence" />}
                </div>
                {s.max_hsk_level != null && (
                  <span className="inline-block rounded-full bg-paper px-2.5 py-0.5 text-[12px] font-bold text-ink-soft">HSK ≤ {s.max_hsk_level}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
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

/** Render a sentence with each occurrence of the target word wrapped in a subtle accent. */
function highlightTarget(sentence: string, target: string) {
  if (!target || !sentence.includes(target)) return sentence;
  const parts = sentence.split(target);
  const out: React.ReactNode[] = [];
  parts.forEach((part, i) => {
    out.push(part);
    if (i < parts.length - 1) {
      out.push(
        <span key={i} className="font-bold text-lime underline decoration-2 underline-offset-4">
          {target}
        </span>,
      );
    }
  });
  return out;
}
