-- =============================================================================
-- Migration 013 — HSK 5 study level.
--
-- words.hsk2025_level: the word's level in the New HSK (2025 syllabus) list.
-- Filled by scripts/06-import-word-lists.ts (npm run db:import-word-lists)
-- from scripts/content/hsk5-list.json; only level 5 is imported. Levels 1–4
-- keep using the HSK 2.0 list (hsk2_level), level 5 uses this column
-- (lib/leitner.ts STUDY_WORD_SQL / studyLevelSql).
-- =============================================================================

ALTER TABLE words ADD COLUMN IF NOT EXISTS hsk2025_level SMALLINT;
CREATE INDEX IF NOT EXISTS words_hsk2025_level_idx ON words (hsk2025_level)
  WHERE hsk2025_level IS NOT NULL;

-- 没法儿 (HSK 5) showed a stray neutral-tone digit: "méifǎr5".
UPDATE words SET pinyin = 'méi fǎr', pinyin_numbered = 'mei2 fa3 r5'
WHERE simplified = '没法儿' AND pinyin = 'méifǎr5';
