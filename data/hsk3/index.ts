// HSK 3 lesson index. Same shape as HSK 1 and 2.
//
// Authored lessons are original content: the official HSK 3 word list and
// grammar points, in the same lesson order as HSK Standard Course 3, with
// newly written dialogues, explanations, exercises and culture notes.
// Lessons not written yet are stubs (title + theme + word hints).

import type { Lesson, LessonSummary } from "@/lib/types";
import lesson1 from "./lessons/1.json";
import lesson2 from "./lessons/2.json";
import lesson3 from "./lessons/3.json";
import lesson4 from "./lessons/4.json";
import lesson5 from "./lessons/5.json";

type StubMeta = {
  number: number;
  title: { hanzi: string; pinyin: string; english: string };
  theme: string;
  wordHints: string[];
};

const STUBS: StubMeta[] = [
  { number: 6, title: { hanzi: "眼镜去哪儿了", pinyin: "Yǎnjìng qù nǎr le", english: "Where did my glasses go?" }, theme: "Losing Things", wordHints: ["突然", "离开", "清楚", "刚才", "帮忙", "特别", "讲", "明白"] },
  { number: 7, title: { hanzi: "我们认识很久了", pinyin: "Wǒmen rènshi hěn jiǔ le", english: "We've known each other a long time" }, theme: "Time & Friends", wordHints: ["同事", "以前", "银行", "久", "感兴趣", "结婚", "欢迎", "迟到"] },
  { number: 8, title: { hanzi: "你去哪儿，我就去哪儿", pinyin: "Nǐ qù nǎr, wǒ jiù qù nǎr", english: "Wherever you go, I'll go" }, theme: "Going Out Together", wordHints: ["又", "满意", "电梯", "层", "害怕", "熊猫", "见面", "安静"] },
  { number: 9, title: { hanzi: "说得跟老师一样好", pinyin: "Shuō de gēn lǎoshī yíyàng hǎo", english: "As good as the teacher" }, theme: "Comparing & Learning", wordHints: ["中文", "班", "一样", "最后", "放心", "一定", "担心", "比较"] },
  { number: 10, title: { hanzi: "骑自行车比坐车方便", pinyin: "Qí zìxíngchē bǐ zuò chē fāngbiàn", english: "Cycling beats taking the bus" }, theme: "Getting Around Town", wordHints: ["个子", "矮", "历史", "体育", "数学", "方便", "自行车", "骑"] },
  { number: 11, title: { hanzi: "出门前关空调", pinyin: "Chū mén qián guān kōngtiáo", english: "Turn off the air conditioner before you go" }, theme: "Daily Habits", wordHints: ["图书馆", "借", "词典", "还", "灯", "会议", "结束", "忘记"] },
  { number: 12, title: { hanzi: "护照放在哪儿了", pinyin: "Hùzhào fàng zài nǎr le", english: "Where did I put my passport?" }, theme: "Travel", wordHints: ["太阳", "西", "生气", "行李箱", "自己", "包", "发现", "护照"] },
  { number: 13, title: { hanzi: "从山上走下来", pinyin: "Cóng shān shang zǒu xiàlai", english: "Walking down the mountain" }, theme: "Family & Memories", wordHints: ["终于", "爷爷", "礼物", "奶奶", "遇到", "一边", "过去", "一般"] },
  { number: 14, title: { hanzi: "先打扫，再休息", pinyin: "Xiān dǎsǎo, zài xiūxi", english: "Clean first, rest later" }, theme: "Housework", wordHints: ["打扫", "干净", "然后", "冰箱", "洗澡", "节目", "月亮", "像"] },
  { number: 15, title: { hanzi: "留学的日子", pinyin: "Liúxué de rìzi", english: "Days studying abroad" }, theme: "Studying Abroad", wordHints: ["留学", "水平", "提高", "练习", "完成", "句子", "其他", "发"] },
  { number: 16, title: { hanzi: "累得不想说话", pinyin: "Lèi de bù xiǎng shuōhuà", english: "Too tired to talk" }, theme: "Health & Routine", wordHints: ["城市", "如果", "认为", "皮鞋", "帽子", "长", "可爱", "米"] },
  { number: 17, title: { hanzi: "办法总是有的", pinyin: "Bànfǎ zǒngshì yǒu de", english: "There's always a way" }, theme: "Solving Problems", wordHints: ["请假", "一共", "邻居", "后来", "爱好", "办法", "饱", "为了"] },
  { number: 18, title: { hanzi: "关于熊猫的故事", pinyin: "Guānyú xióngmāo de gùshi", english: "A story about pandas" }, theme: "Animals & Nature", wordHints: ["向", "万", "只", "嘴", "动物", "段", "不但……而且……", "有名"] },
  { number: 19, title: { hanzi: "黄河边上", pinyin: "Huáng Hé biān shang", english: "On the banks of the Yellow River" }, theme: "Places & Seasons", wordHints: ["耳朵", "脸", "短", "马", "张", "位", "蓝", "秋"] },
  { number: 20, title: { hanzi: "只有努力才有好成绩", pinyin: "Zhǐyǒu nǔlì cái yǒu hǎo chéngjì", english: "Only hard work brings good results" }, theme: "Growing Up", wordHints: ["照相机", "被", "难过", "东", "信用卡", "关心", "只有……才……", "成绩"] },
];

const REAL_LESSONS: Lesson[] = [
  lesson1 as Lesson,
  lesson2 as Lesson,
  lesson3 as Lesson,
  lesson4 as Lesson,
  lesson5 as Lesson,
];

export const hsk3Lessons: Lesson[] = Array.from({ length: 20 }, (_, i) => {
  const number = i + 1;
  const real = REAL_LESSONS.find((l) => l.number === number);
  if (real) return real;
  const stub = STUBS.find((s) => s.number === number)!;
  return {
    id: `hsk3-${number}`,
    level: 3,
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

export function hsk3Summaries(): LessonSummary[] {
  return hsk3Lessons.map((l) => ({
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
