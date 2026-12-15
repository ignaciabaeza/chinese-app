// HSK 4 lesson index. Same shape as HSK 1–3.
//
// Authored lessons are original content: the official HSK 4 word list and
// grammar points, in the same lesson order as HSK Standard Course 4 (4上 =
// lessons 1–10, 4下 = 11–20), with newly written dialogues, explanations,
// exercises and culture notes. Each lesson has 5 situations: 4 dialogues and
// a short prose text. Lessons not written yet are stubs (title + theme + word
// hints).

import type { Lesson, LessonSummary } from "@/lib/types";
import lesson1 from "./lessons/1.json";
import lesson2 from "./lessons/2.json";
import lesson3 from "./lessons/3.json";
import lesson4 from "./lessons/4.json";
import lesson5 from "./lessons/5.json";
import lesson6 from "./lessons/6.json";
import lesson7 from "./lessons/7.json";
import lesson8 from "./lessons/8.json";
import lesson9 from "./lessons/9.json";
import lesson10 from "./lessons/10.json";
import lesson11 from "./lessons/11.json";
import lesson12 from "./lessons/12.json";
import lesson13 from "./lessons/13.json";
import lesson14 from "./lessons/14.json";
import lesson15 from "./lessons/15.json";
import lesson16 from "./lessons/16.json";
import lesson17 from "./lessons/17.json";
import lesson18 from "./lessons/18.json";
import lesson19 from "./lessons/19.json";
import lesson20 from "./lessons/20.json";

type StubMeta = {
  number: number;
  title: { hanzi: string; pinyin: string; english: string };
  theme: string;
  wordHints: string[];
};

// All 20 lessons are authored; kept for the stub fallback below.
const STUBS: StubMeta[] = [];

const REAL_LESSONS: Lesson[] = [
  lesson1 as Lesson,
  lesson2 as Lesson,
  lesson3 as Lesson,
  lesson4 as Lesson,
  lesson5 as Lesson,
  lesson6 as Lesson,
  lesson7 as Lesson,
  lesson8 as Lesson,
  lesson9 as Lesson,
  lesson10 as Lesson,
  lesson11 as Lesson,
  lesson12 as Lesson,
  lesson13 as Lesson,
  lesson14 as Lesson,
  lesson15 as Lesson,
  lesson16 as Lesson,
  lesson17 as Lesson,
  lesson18 as Lesson,
  lesson19 as Lesson,
  lesson20 as Lesson,
];

export const hsk4Lessons: Lesson[] = Array.from({ length: 20 }, (_, i) => {
  const number = i + 1;
  const real = REAL_LESSONS.find((l) => l.number === number);
  if (real) return real;
  const stub = STUBS.find((s) => s.number === number)!;
  return {
    id: `hsk4-${number}`,
    level: 4,
    number,
    title: stub.title,
    theme: stub.theme,
    stub: true,
    warmUp: {
      instruction: { hanzi: "本课词语预览", english: "Lesson word preview (full content coming soon)" },
      items: stub.wordHints.map((h) => ({ hanzi: h, pinyin: "", english: "" })),
    },
  };
});

export function hsk4Summaries(): LessonSummary[] {
  return hsk4Lessons.map((l) => ({
    id: l.id,
    level: l.level,
    number: l.number,
    title: l.title,
    theme: l.theme,
    wordCount: countWords(l),
    grammarCount: l.notes?.length ?? 0,
    stub: l.stub ?? false,
  }));
}

function countWords(l: Lesson): number {
  if (!l.texts) return l.warmUp?.items.length ?? 0;
  return l.texts.reduce((sum, t) => sum + t.newWords.length + (t.properNouns?.length ?? 0), 0);
}
