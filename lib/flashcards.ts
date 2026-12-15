// Server-only helper for the /flashcards module: a one-shot shuffled deck of
// vocab words with an example sentence. Drill answers are graded client-side
// through /api/review/grade, so they move the same Leitner boxes as /review.

import "server-only";
import { pool } from "@/lib/db";
import { STUDY_WORD_SQL, studyLevelSql, badgeLevelSql } from "@/lib/leitner";
import type { StudyLevel } from "@/lib/leitner-rules";

export interface FlashcardSentence {
  id: number;
  simplified: string;
  pinyin: string | null;
  english: string;
  audio_path: string | null;
}

export interface Flashcard {
  word_id: number | null;   // null for a custom word in a user deck
  deck_card_id: number | null; // set for a custom word in a user deck
  simplified: string;
  pinyin: string;
  meanings: string[];
  hsk2_level: number | null;
  audio_path: string | null;
  example: FlashcardSentence | null;
}

export type DeckLevel = "all" | StudyLevel;
/** size "all" returns every matching word (cap 500 for safety) */
export type DeckSize = number | "all";

/**
 * Build a one-shot deck. Picks words filtered by HSK level, shuffles by
 * random(), then in a second query fetches one short example sentence per
 * word from sentence_words. Words with no matching sentence still appear
 * in the deck (example = null).
 */
/**
 * Build a deck scoped to one lesson's vocab. Returns null if the lesson
 * row doesn't exist (e.g. importer hasn't been run for it). The deck
 * includes every lesson_word linked to that lesson; the caller can cap.
 */
export async function getLessonFlashcardDeck(book: string, lessonNumber: number): Promise<{
  lesson: { id: number; book: string; number: number; title_hanzi: string };
  deck: Flashcard[];
} | null> {
  const { rows: lessonRows } = await pool.query<{ id: number; book: string; number: number; title_hanzi: string }>(
    "SELECT id, book, number, title_hanzi FROM lessons WHERE book = $1 AND number = $2",
    [book, lessonNumber],
  );
  const lesson = lessonRows[0];
  if (!lesson) return null;

  const { rows: wordRows } = await pool.query<{
    id: number; simplified: string; pinyin: string;
    meanings: string[]; hsk2_level: number | null; audio_path: string | null;
  }>(
    `SELECT w.id, w.simplified, w.pinyin, w.meanings, ${badgeLevelSql()} AS hsk2_level, w.audio_path
     FROM lesson_words lw
     JOIN words w ON w.id = lw.word_id
     WHERE lw.lesson_id = $1
     ORDER BY random()`,
    [lesson.id],
  );

  const deck = await attachExamples(wordRows);
  return { lesson, deck };
}

export async function attachExamples(wordRows: Array<{
  id: number; simplified: string; pinyin: string;
  meanings: string[]; hsk2_level: number | null; audio_path: string | null;
}>): Promise<Flashcard[]> {
  if (wordRows.length === 0) return [];
  const wordIds = wordRows.map((w) => w.id);
  const { rows: sentRows } = await pool.query<FlashcardSentence & { word_id: number }>(
    `SELECT DISTINCT ON (sw.word_id)
            sw.word_id, s.id, s.simplified, s.pinyin, s.english, s.audio_path
     FROM sentence_words sw
     JOIN sentences s ON s.id = sw.sentence_id
     WHERE sw.word_id = ANY($1::int[])
     ORDER BY sw.word_id, COALESCE(s.length, 99)`,
    [wordIds],
  );
  const examples = new Map<number, FlashcardSentence>();
  for (const r of sentRows) {
    examples.set(r.word_id, {
      id: r.id, simplified: r.simplified, pinyin: r.pinyin, english: r.english, audio_path: r.audio_path,
    });
  }
  return wordRows.map((w) => ({
    word_id: w.id, deck_card_id: null, simplified: w.simplified, pinyin: w.pinyin, meanings: w.meanings,
    hsk2_level: w.hsk2_level, audio_path: w.audio_path,
    example: examples.get(w.id) ?? null,
  }));
}

export async function getFlashcardDeck(level: DeckLevel, size: DeckSize): Promise<Flashcard[]> {
  const levelClause = level === "all" ? STUDY_WORD_SQL : studyLevelSql(1);
  const params: unknown[] = level === "all" ? [] : [level];

  // Pick the words. Size cap of 500 even when "all" so we don't ship a 5MB JSON.
  const hardCap = 500;
  const limit = size === "all" ? hardCap : Math.max(1, Math.min(hardCap, size));

  const { rows: wordRows } = await pool.query<{
    id: number; simplified: string; pinyin: string;
    meanings: string[]; hsk2_level: number | null; audio_path: string | null;
  }>(
    `SELECT w.id, w.simplified, w.pinyin, w.meanings, ${badgeLevelSql()} AS hsk2_level, w.audio_path
     FROM words w
     WHERE ${levelClause}
     ORDER BY random()
     LIMIT ${limit}`,
    params,
  );
  if (wordRows.length === 0) return [];

  return attachExamples(wordRows);
}
