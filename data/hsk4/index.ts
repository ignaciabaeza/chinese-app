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

type StubMeta = {
  number: number;
  title: { hanzi: string; pinyin: string; english: string };
  theme: string;
  wordHints: string[];
};

const STUBS: StubMeta[] = [
  { number: 9, title: { hanzi: "阳光总在风雨后", pinyin: "Yángguāng zǒng zài fēngyǔ hòu", english: "The sun will shine again after the storm" }, theme: "Setbacks & Success", wordHints: ["放弃", "坚持", "失败", "勇敢", "经历", "理想", "结果", "难道"] },
  { number: 10, title: { hanzi: "幸福的标准", pinyin: "Xìngfú de biāozhǔn", english: "Standards of happiness" }, theme: "Happiness", wordHints: ["条件", "职业", "经济", "将来", "建议", "优秀", "由于", "确实"] },
  { number: 11, title: { hanzi: "读书好，读好书，好读书", pinyin: "Dú shū hǎo, dú hǎo shū, hào dú shū", english: "Reading is good; read good books, love reading" }, theme: "Reading", wordHints: ["连", "否则", "无论", "然而", "同时"] },
  { number: 12, title: { hanzi: "用心发现世界", pinyin: "Yòng xīn fāxiàn shìjiè", english: "Discover the world with your heart" }, theme: "Curiosity", wordHints: ["并且", "对于", "相反"] },
  { number: 13, title: { hanzi: "喝着茶看京剧", pinyin: "Hēzhe chá kàn jīngjù", english: "Drinking tea while watching Peking opera" }, theme: "Traditional Arts", wordHints: ["大概", "偶尔", "由", "进行", "随着"] },
  { number: 14, title: { hanzi: "保护地球母亲", pinyin: "Bǎohù dìqiú mǔqīn", english: "Protect our Mother Earth" }, theme: "Environment", wordHints: ["够", "以", "既然", "于是", "什么的"] },
  { number: 15, title: { hanzi: "教育孩子的艺术", pinyin: "Jiàoyù háizi de yìshù", english: "The art of educating children" }, theme: "Parenting", wordHints: ["想起来", "千万", "左右"] },
  { number: 16, title: { hanzi: "生活可以更美好", pinyin: "Shēnghuó kěyǐ gèng měihǎo", english: "Life can be better" }, theme: "Better Living", wordHints: ["可", "恐怕", "到底", "敢"] },
  { number: 17, title: { hanzi: "人与自然", pinyin: "Rén yǔ zìrán", english: "Humans and nature" }, theme: "Nature", wordHints: ["倒", "干", "趟", "仍然"] },
  { number: 18, title: { hanzi: "科技与世界", pinyin: "Kējì yǔ shìjiè", english: "Science, technology and the world" }, theme: "Technology", wordHints: ["是否", "受不了", "接着", "除此以外"] },
  { number: 19, title: { hanzi: "生活的味道", pinyin: "Shēnghuó de wèidào", english: "The taste of life" }, theme: "Life Lessons", wordHints: ["出来", "总的来说", "在于"] },
  { number: 20, title: { hanzi: "路上的风景", pinyin: "Lù shang de fēngjǐng", english: "The view along the way" }, theme: "Journeys", wordHints: ["究竟", "起来"] },
];

const REAL_LESSONS: Lesson[] = [
  lesson1 as Lesson,
  lesson2 as Lesson,
  lesson3 as Lesson,
  lesson4 as Lesson,
  lesson5 as Lesson,
  lesson6 as Lesson,
  lesson7 as Lesson,
  lesson8 as Lesson,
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
