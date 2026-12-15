"use client";

// "Practice" step of the lesson stepper: everything from the authored lesson
// JSON that isn't dialogue / vocab / grammar — exercises, pinyin drills,
// characters, the pair-work activity and the culture note. Any section the
// lesson doesn't have is skipped.

import { useState } from "react";
import HanziAnimation from "@/components/HanziAnimation";
import type { Lesson, Exercise } from "@/lib/types";

export type LessonExtras = Pick<Lesson, "exercises" | "pinyinSection" | "characters" | "application" | "saying" | "culture">;


export default function PracticeStep({ extras }: { extras: LessonExtras | null }) {
  const [showPinyin, setShowPinyin] = useState(true);
  if (!extras) {
    return <p className="text-sm text-ink-soft">No extra practice for this lesson yet.</p>;
  }
  const { exercises, pinyinSection, characters, application, saying, culture } = extras;
  const hasChars = Boolean(characters?.strokes?.length || characters?.singleComponentChars?.length || characters?.radicals?.length);

  return (
    <div className="space-y-8">
      {exercises && exercises.length > 0 && (
        <Section title="Exercises" hanzi="练习"
          action={
            <button onClick={() => setShowPinyin((v) => !v)} className="inline-flex min-h-[44px] items-center text-[14px] font-bold text-lilac">
              {showPinyin ? "Hide pinyin" : "Show pinyin"}
            </button>
          }
        >
          {exercises.map((ex) => <ExerciseCard key={ex.number} ex={ex} showPinyin={showPinyin} />)}
        </Section>
      )}

      {pinyinSection && pinyinSection.drills.length > 0 && (
        <Section title="Pronunciation" hanzi="语音">
          {pinyinSection.drills.map((d) => (
            <Card key={d.number}>
              <CardTitle hanzi={d.title.hanzi} english={d.title.english} />
              {d.explanation && <p className="text-sm mb-2 text-ink-soft">{d.explanation.english}</p>}
              {d.syllables && d.syllables.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {d.syllables.map((s, i) => (
                    <span key={i} className="rounded-full bg-paper px-3 py-1 font-pinyin text-[15px] font-semibold text-lilac">{s}</span>
                  ))}
                </div>
              )}
              {d.subRules?.map((r, i) => (
                <div key={i} className="mt-3">
                  <p className="text-sm text-ink">{r.rule.english}</p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {r.examples.map((e, j) => (
                      <span key={j} className="text-xs text-ink-soft">
                        <span className="font-pinyin font-semibold text-lilac">{e.pinyin}</span>{e.english ? ` (${e.english})` : ""}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </Card>
          ))}
        </Section>
      )}

      {hasChars && characters && (
        <Section title="Characters" hanzi="汉字">
          {characters.singleComponentChars && characters.singleComponentChars.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {characters.singleComponentChars.map((c) => (
                <Card key={c.id}>
                  <div className="flex gap-3 items-start">
                    <HanziAnimation char={c.hanzi} size={88} />
                    <div className="min-w-0">
                      <div lang="zh-CN" className="font-hanzi text-2xl text-ink">{c.hanzi}</div>
                      <div className="text-xs text-ink-soft">
                        <span className="font-pinyin font-semibold text-lilac">{c.pinyin}</span> · {c.meaning}
                        {c.strokeCount ? ` · ${c.strokeCount} strokes` : ""}
                      </div>
                      {c.etymology && <p className="text-xs mt-1 text-ink-soft">{c.etymology}</p>}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
          {characters.strokes && characters.strokes.length > 0 && (
            <Card>
              <div className="mb-2 text-[14px] font-bold text-lilac">Strokes</div>
              <div className="space-y-2">
                {characters.strokes.map((s, i) => (
                  <div key={i} className="flex items-baseline gap-3 flex-wrap">
                    <span lang="zh-CN" className="font-hanzi text-2xl w-8 text-center text-ink">{s.shape}</span>
                    <span className="text-sm text-ink">{s.name.hanzi}</span>
                    <span className="text-xs text-ink-soft">
                      <span className="font-pinyin font-semibold text-lilac">{s.name.pinyin}</span> · {s.name.english}
                    </span>
                    <span className="text-xs text-ink-soft">e.g. {s.examples.map((e) => e.hanzi).join(" ")}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {characters.radicals && characters.radicals.length > 0 && (
            <Card>
              <div className="mb-2 text-[14px] font-bold text-lilac">Radicals</div>
              <div className="space-y-2">
                {characters.radicals.map((r, i) => (
                  <div key={i} className="flex items-baseline gap-3 flex-wrap">
                    <span lang="zh-CN" className="font-hanzi text-2xl w-8 text-center text-ink">{r.hanzi}</span>
                    <span className="text-xs text-ink-soft">
                      <span className="font-pinyin font-semibold text-lilac">{r.pinyin}</span> · {r.english}
                    </span>
                    <span lang="zh-CN" className="font-hanzi text-sm text-ink">{r.examples.join(" ")}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </Section>
      )}

      {application && (
        <Section title="Use it" hanzi="运用">
          <Card>
            <p className="text-sm text-ink">{application.prompt.english}</p>
            {application.activities && application.activities.length > 0 && (
              <ul className="mt-2 space-y-1 list-disc pl-5 text-sm text-ink-soft">
                {application.activities.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            )}
          </Card>
        </Section>
      )}

      {saying && (
        <Section title="Saying" hanzi="俗语">
          <Card>
            <div lang="zh-CN" className="font-hanzi text-xl text-ink">{saying.hanzi}</div>
            <div className="font-pinyin text-[16px] font-semibold text-lilac">{saying.pinyin}</div>
            <div className="text-xs mt-1 font-bold text-lilac">“{saying.english}”</div>
            <p className="text-sm mt-2 text-ink-soft">{saying.meaning}</p>
          </Card>
        </Section>
      )}

      {culture && (
        <Section title="Culture" hanzi="文化">
          <Card>
            <CardTitle hanzi={culture.title.hanzi} english={culture.title.english} />
            <div className="space-y-2">
              {culture.body.split(/\n\s*\n/).map((para, i) => (
                <p key={i} className="text-sm whitespace-pre-line text-ink-soft">{para}</p>
              ))}
            </div>
          </Card>
        </Section>
      )}
    </div>
  );
}

// ─── Exercises ───────────────────────────────────────────────────────────────

/** Match items are written "question — answer" (one or two em dashes). */
function splitPair(s: string): [string, string | null] {
  const m = s.split(/\s*—{1,2}\s*/);
  return m.length >= 2 ? [m[0], m.slice(1).join(" — ")] : [s, null];
}

function ExerciseCard({ ex, showPinyin }: { ex: Exercise; showPinyin: boolean }) {
  const items = ex.items ?? [];
  return (
    <Card>
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-xs font-bold text-lilac">{ex.number}.</span>
        <span className="text-sm text-ink">{ex.prompt.english}</span>
      </div>
      {ex.type === "role_play" && items.length === 0 && (
        <p className="text-xs text-ink-soft">
          Use the Read step: take turns reading speaker A and B aloud, then swap.
        </p>
      )}
      {items.length > 0 && (
        <ol className="space-y-2">
          {items.map((it, i) => (
            <li key={i}>
              {ex.type === "fill_blanks" ? <FillBlank item={it} showPinyin={showPinyin} />
                : ex.type === "match" ? <MatchPair item={it} showPinyin={showPinyin} />
                : <PlainItem item={it} showPinyin={showPinyin} />}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

type Item = NonNullable<Exercise["items"]>[number];

function PlainItem({ item, showPinyin }: { item: Item; showPinyin: boolean }) {
  return (
    <div className="flex flex-col">
      {item.hanzi && <span lang="zh-CN" className="font-hanzi text-ink">{item.hanzi}</span>}
      {showPinyin && item.pinyin && <span className="font-pinyin text-[14px] font-semibold text-lilac">{item.pinyin}</span>}
      {item.english && <span className="text-xs text-ink-soft">{item.english}</span>}
    </div>
  );
}

function FillBlank({ item, showPinyin }: { item: Item; showPinyin: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const parts = (item.hanzi ?? "").split(/_{2,}/);
  return (
    <div className="flex flex-col">
      <span lang="zh-CN" className="font-hanzi text-ink">
        {parts.map((p, i) => (
          <span key={i}>
            {p}
            {i < parts.length - 1 && (
              <button
                type="button"
                onClick={() => setRevealed((v) => !v)}
                disabled={!item.blank}
                className={`mx-1 inline-flex min-h-[40px] min-w-[2.5em] items-center justify-center rounded-[12px] px-2 align-middle ${revealed ? "bg-lime text-on-color" : "border-2 border-ink text-transparent"}`}
                aria-label={revealed ? `Answer: ${item.blank}` : "Reveal answer"}
              >
                {item.blank ?? "＿"}
              </button>
            )}
          </span>
        ))}
      </span>
      {showPinyin && item.pinyin && <span className="font-pinyin text-[14px] font-semibold text-lilac">{item.pinyin}</span>}
      {item.english && <span className="text-xs text-ink-soft">{item.english}</span>}
    </div>
  );
}

function MatchPair({ item, showPinyin }: { item: Item; showPinyin: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const [q, a] = splitPair(item.hanzi ?? "");
  const [qp, ap] = splitPair(item.pinyin ?? "");
  const [qe, ae] = splitPair(item.english ?? "");
  if (a === null) return <PlainItem item={item} showPinyin={showPinyin} />;
  return (
    <button type="button" onClick={() => setRevealed((v) => !v)} className="flex w-full flex-col text-left">
      <span lang="zh-CN" className="font-hanzi text-ink">{q}</span>
      {showPinyin && item.pinyin && <span className="font-pinyin text-[14px] font-semibold text-lilac">{qp}</span>}
      {qe && <span className="text-xs text-ink-soft">{qe}</span>}
      {revealed ? (
        <span className="mt-1 border-l-[3px] border-lime pl-3">
          <span lang="zh-CN" className="block font-hanzi text-lime">{a}</span>
          {showPinyin && ap && <span className="block font-pinyin text-[14px] font-semibold text-lilac">{ap}</span>}
          {ae && <span className="text-xs block text-ink-soft">{ae}</span>}
        </span>
      ) : (
        <span className="text-xs mt-1 font-bold text-lilac">Think of a reply, then tap to check →</span>
      )}
    </button>
  );
}

// ─── Layout atoms ────────────────────────────────────────────────────────────

function Section({ title, hanzi, action, children }: { title: string; hanzi: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-[22px] text-ink">
          <span lang="zh-CN" className="mr-2 font-hanzi font-bold text-lime">{hanzi}</span>{title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-tile bg-surface p-5">{children}</div>;
}

function CardTitle({ hanzi, english }: { hanzi: string; english: string }) {
  return (
    <div className="mb-2">
      <p lang="zh-CN" className="font-hanzi text-[19px] font-bold text-ink">{hanzi}</p>
      <p className="font-display text-[16px] text-ink-soft">{english}</p>
    </div>
  );
}
