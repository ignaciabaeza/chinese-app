// Static "how to use the app" guide. Linked from Home and the Library hub.
// Box intervals come from lib/leitner-rules.ts so the guide can't drift
// from the scheduler.

import Link from "next/link";
import { BOX_DAYS, BOX_NAMES, MASTERED_DAYS } from "@/lib/leitner-rules";
import { Arrow, ButtonLink, CheckIcon, CrossIcon } from "@/components/ui";

export const metadata = { title: "How to use · 汉语学习" };

const LINK = "font-bold text-lilac underline underline-offset-4";

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-[760px] md:max-w-none space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">How to use <span lang="zh-CN" className="font-hanzi font-bold">汉语学习</span></h1>
        <p className="mt-1 text-[16px] text-ink-soft md:mt-3 md:text-[18px]">
          Learn a lesson, then let the app tell you what to review each day.
        </p>
      </div>

      <Contents />

      <Section id="idea" n={1} hanzi="道" title="The idea in one minute">
        <p>The app has three parts, one per tab:</p>
        <ul className="space-y-2 mt-2">
          <Bullet><b>Course</b>: the HSK lessons, in order. This is where new words and grammar come from.</Bullet>
          <Bullet><b>Practice</b>: everything that trains your memory (review, writing, listening, shadowing, flashcards).</Bullet>
          <Bullet><b>Library</b>: things to look up whenever you want (dictionary, reader, grammar).</Bullet>
        </ul>
        <p className="mt-3">
          A good day looks like this: clear the cards that are due in <b>Review</b>, then do a lesson or a drill if you have time.
        </p>
        <Callout>
          <Link href="/auth" className={LINK}>Sign in</Link> to save your progress.
          Without an account you can use everything, but nothing is remembered.
        </Callout>
      </Section>

      <Section id="course" n={2} hanzi="课" title="Do a lesson">
        <p>
          Open <b>Course</b>, choose a level, then a lesson. Each lesson is a short guided path. Tap <b>Continue</b> to move through it:
        </p>
        <ol className="mt-3 space-y-2">
          <Step n={1} title="Listen">Hear the lesson dialogues before reading them.</Step>
          <Step n={2} title="Read">Read the dialogues with pinyin and translation.</Step>
          <Step n={3} title="Vocab">The lesson&apos;s new words. Tap <b>Add to deck</b> to start studying them in Review.</Step>
          <Step n={4} title="Grammar">The grammar points, with examples and pattern tables.</Step>
          <Step n={5} title="Practice">Exercises, pronunciation, characters and culture notes.</Step>
          <Step n={6} title="Done">Your summary for the lesson.</Step>
        </ol>
        <Callout>
          The HSK 1–5 words are already waiting as New words when you sign in. <b>Add to deck</b> is useful
          for words from other levels or to make sure a lesson&apos;s words are included.
        </Callout>
      </Section>

      <Section id="leitner" n={3} hanzi="盒" title="How review works">
        <p>
          Every word is a card, and every card has a stage that says how well you know it. The further along
          the stage, the longer the app waits before showing you that word again. This is the <b>Leitner method</b>:
          you spend your time on the words you&apos;re forgetting, not on the ones you already know.
        </p>

        <BoxDiagram />

        <p className="mt-4">Each time you see a card, you answer honestly:</p>
        <ul className="space-y-2 mt-2">
          <Bullet>
            <b className="inline-flex items-center gap-1 text-lime"><CheckIcon size={14} />Know it</b>: the card moves <b>one stage forward</b> and comes back later.
            A new word you already know goes straight to {BOX_NAMES[2]}.
          </Bullet>
          <Bullet>
            <b className="inline-flex items-center gap-1 text-orange"><CrossIcon size={14} />Don&apos;t know</b>: the card goes <b>back to {BOX_NAMES[1]}</b> and you&apos;ll see it again today.
          </Bullet>
          <Bullet>
            <b>{BOX_NAMES[5]}</b> is the last stage. If you still know the word, it stays there and is checked every {MASTERED_DAYS} days.
          </Bullet>
          <Bullet>
            Answering <b>Know it</b> on a card that isn&apos;t due yet (for example in Flashcards) doesn&apos;t move it. Only due cards move forward.
          </Bullet>
        </ul>

        <Example />

        <p className="mt-4">
          After each answer you&apos;ll see a short line like <Mono>长 · {BOX_NAMES[2]} → {BOX_NAMES[3]}</Mono> so you always know where the card went.
          The Home page shows how many of your words are in each stage.
        </p>

        <p className="mt-4">Each word has three separate cards, because knowing a word in one way doesn&apos;t mean you know it in the others:</p>
        <ul className="space-y-2 mt-2">
          <Bullet><b>Recognition</b>: see the characters and remember the meaning (Review, Flashcards).</Bullet>
          <Bullet><b>Listening</b>: hear the word and recognize it (Review in listening mode, Tone drill).</Bullet>
          <Bullet><b>Writing</b>: write the characters stroke by stroke (Writing).</Bullet>
        </ul>
        <Callout>
          The days follow your own time zone, so &quot;due today&quot; means today where you are.
        </Callout>
      </Section>

      <Section id="daily" n={4} hanzi="日" title="Your daily routine">
        <ol className="space-y-2">
          <Step n={1} title="Review">
            Open <Link href="/review" className={LINK}>Review</Link>. Look at the card, try to remember it,
            then tap <b>Reveal</b> and answer honestly. Due cards come first, then a few new words.
          </Step>
          <Step n={2} title="Writing">
            In <Link href="/writing" className={LINK}>Writing</Link>, draw each character. The app shows the stroke order if you get stuck.
          </Step>
          <Step n={3} title="Listening">
            In <Link href="/listening" className={LINK}>Listening</Link>, the tone drill updates your listening progress;
            dictation trains your ear with full sentences.
          </Step>
          <Step n={4} title="Something new">
            If you still have energy, do the next lesson in <Link href="/course" className={LINK}>Course</Link>.
          </Step>
        </ol>
        <Callout>
          Short and daily works better than long and occasional. Ten minutes of Review every day beats an hour once a week.
        </Callout>
      </Section>

      <Section id="decks" n={5} hanzi="卡" title="Study your own words">
        <p>You can make decks with the words you care about and study only those.</p>
        <ol className="mt-3 space-y-2">
          <Step n={1} title="Create a deck">
            Go to <Link href="/flashcards" className={LINK}>Flashcards</Link> and tap <b>New deck</b>.
          </Step>
          <Step n={2} title="Add words">
            Search the dictionary and add words. If a word isn&apos;t in the dictionary, add it as a <b>custom</b> word with your own meaning.
          </Step>
          <Step n={3} title="Pick it anywhere">
            In Review, Writing, Listening and Flashcards, use the <b>Study from</b> selector at the top and choose your deck.
          </Step>
        </ol>
        <Callout>
          Your deck words share the same progress as everything else: a word you learn in your deck also counts as learned in HSK practice.
          Custom words have no audio, so they don&apos;t appear in listening practice.
        </Callout>
      </Section>

      <Section id="tools" n={6} hanzi="具" title="Every tool, briefly">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Tool href="/review" hanzi="复" title="Review" sub="Today's due cards. Recognition or listening mode." />
          <Tool href="/writing" hanzi="写" title="Writing" sub="Stroke-order practice, with its own progress." />
          <Tool href="/listening" hanzi="听" title="Listening" sub="Tone drill (saves progress) and sentence dictation." />
          <Tool href="/shadowing" hanzi="说" title="Shadowing" sub="Listen to an HSK word, record yourself, compare your pronunciation." />
          <Tool href="/flashcards" hanzi="卡" title="Flashcards" sub="Shuffle a deck freely. Answers on due cards count as review." />
          <Tool href="/vocab" hanzi="词" title="Dictionary" sub="Every HSK word with examples, audio and stroke order." />
          <Tool href="/reader" hanzi="读" title="Reader" sub="Tap any word in a text to see its meaning. Paste your own texts." />
          <Tool href="/grammar" hanzi="法" title="Grammar" sub="All grammar points by level, with sentence-building drills." />
        </div>
      </Section>

      <Section id="keys" n={7} hanzi="键" title="Keyboard shortcuts">
        <p>On a computer you can study without the mouse:</p>
        <div className="mt-3 overflow-hidden rounded-tile bg-paper">
          <Key k="Space" what="Reveal the answer (Review)" />
          <Key k="1" what="Don't know" />
          <Key k="2" what="Know it" />
          <Key k="R" what="Play the audio again (listening cards)" />
          <Key k="← →" what="Previous / next card (Flashcards)" />
        </div>
      </Section>

      <div className="pb-4 text-center">
        <ButtonLink href="/review">Start reviewing <Arrow /></ButtonLink>
      </div>
    </div>
  );
}

// ─── Pieces ──────────────────────────────────────────────────────────────────

const SECTIONS = [
  ["idea", "The idea"],
  ["course", "Do a lesson"],
  ["leitner", "How review works"],
  ["daily", "Daily routine"],
  ["decks", "Your own words"],
  ["tools", "Every tool"],
  ["keys", "Shortcuts"],
] as const;

function Contents() {
  return (
    <nav aria-label="Contents" className="flex flex-wrap gap-2">
      {SECTIONS.map(([id, label]) => (
        <a key={id} href={`#${id}`} className="inline-flex min-h-[44px] items-center rounded-full bg-surface px-4 text-[14px] font-bold text-ink hover:bg-line">{label}</a>
      ))}
    </nav>
  );
}

function Section({ id, n, hanzi, title, children }: {
  id: string; n: number; hanzi: string; title: string; children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded-card bg-surface p-5 sm:p-7">
      <div className="mb-4 flex items-center gap-4">
        <span lang="zh-CN" className="flex h-14 w-14 flex-none items-center justify-center rounded-[18px] bg-lime font-hanzi text-[30px] font-bold text-on-color">{hanzi}</span>
        <h2 className="font-display text-[22px] leading-tight sm:text-[26px]">
          <span className="text-ink-soft">{n}.</span> {title}
        </h2>
      </div>
      <div className="text-[16px] leading-relaxed text-ink">
        {children}
      </div>
    </section>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-[0.6em] h-2 w-2 flex-none rounded-full bg-lilac" />
      <span>{children}</span>
    </li>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-lilac text-[14px] font-bold text-on-color">
        {n}
      </span>
      <span className="pt-0.5"><b>{title}</b> · {children}</span>
    </li>
  );
}

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-tile bg-paper px-5 py-4 text-[15px] leading-relaxed text-ink-soft">
      {children}
    </div>
  );
}

function Mono({ children }: { children: React.ReactNode }) {
  return <span className="whitespace-nowrap rounded-full bg-paper px-3 py-0.5 text-[14px] font-bold text-ink">{children}</span>;
}

const STAGE_MEANINGS = [
  "",
  "Just met it, or forgot it. You'll see it again tomorrow.",
  "You remembered it once. It starts to stick.",
  "You remember it most of the time.",
  "You remember it easily, even after a week.",
  "You know it. Checked now and then so it stays that way.",
];

/** The five stages with their intervals and what each one means. */
function BoxDiagram() {
  const boxes = BOX_DAYS.slice(1);
  return (
    <div className="mt-4 space-y-2">
      {boxes.map((days, i) => (
        <div key={i} className="flex items-center gap-4 rounded-tile bg-paper px-4 py-3">
          <div className="w-24 flex-none">
            <p className={`font-display text-[18px] leading-tight ${i === 0 ? "text-orange" : i === boxes.length - 1 ? "text-lime" : "text-ink"}`}>
              {BOX_NAMES[i + 1]}
            </p>
            <p className="text-[12px] font-semibold text-ink-soft">
              {i === boxes.length - 1 ? `every ${days}–${MASTERED_DAYS} days` : days === 1 ? "every day" : `every ${days} days`}
            </p>
          </div>
          <p className="text-[14px] text-ink-soft">{STAGE_MEANINGS[i + 1]}</p>
        </div>
      ))}
      <p className="pt-1 text-[14px] text-ink-soft">
        <b className="text-lime">Know it</b> moves a word one step down this list.{" "}
        <b className="text-orange">Don&apos;t know</b> sends it back to {BOX_NAMES[1]}.
      </p>
    </div>
  );
}

/** One word's path through the boxes, with real intervals. */
function Example() {
  const rows: [string, string][] = [
    ["Day 1", `You see 长 for the first time and know it → ${BOX_NAMES[2]}, back in ${BOX_DAYS[2]} days.`],
    [`Day ${1 + BOX_DAYS[2]}`, `You still know it → ${BOX_NAMES[3]}, back in ${BOX_DAYS[3]} days.`],
    [`Day ${1 + BOX_DAYS[2] + BOX_DAYS[3]}`, `You forgot it → ${BOX_NAMES[1]}, you see it again today.`],
    [`Day ${2 + BOX_DAYS[2] + BOX_DAYS[3]}`, `You know it again → ${BOX_NAMES[2]}, and it moves forward again.`],
  ];
  return (
    <div className="mt-4 rounded-tile bg-paper p-5">
      <p className="mb-2 text-[14px] font-bold text-ink-soft">Example</p>
      <ul className="space-y-2 text-[15px]">
        {rows.map(([day, text]) => (
          <li key={day} className="flex gap-3">
            <span className="w-16 flex-none font-bold text-lilac">{day}</span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tool({ href, hanzi, title, sub }: { href: string; hanzi: string; title: string; sub: string }) {
  return (
    <Link href={href} className="flex items-center gap-4 rounded-tile bg-paper px-4 py-4 hover:bg-line">
      <span lang="zh-CN" className="flex h-12 w-12 flex-none items-center justify-center rounded-[16px] bg-ink font-hanzi text-[24px] font-bold text-on-color">{hanzi}</span>
      <div className="min-w-0">
        <p className="font-display text-[18px] leading-tight">{title}</p>
        <p className="text-[14px] text-ink-soft">{sub}</p>
      </div>
    </Link>
  );
}

function Key({ k, what }: { k: string; what: string }) {
  return (
    <div className="flex items-center gap-4 border-b border-line px-4 py-3 text-[15px] last:border-b-0">
      <kbd className="w-16 flex-none rounded-full bg-surface py-1 text-center font-sans text-[14px] font-bold text-ink">{k}</kbd>
      <span className="text-ink-soft">{what}</span>
    </div>
  );
}
