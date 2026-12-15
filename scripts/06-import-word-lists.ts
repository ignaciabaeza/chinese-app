/**
 * Imports the HSK 5 word list (New HSK, 2025 syllabus — 1600 entries,
 * transcribed from the official list into scripts/content/hsk5-list.json)
 * into `words.hsk2025_level`, which makes those words study level 5
 * (lib/leitner.ts STUDY_WORD_SQL / studyLevelSql).
 *
 *   npm run db:import-word-lists            # write
 *   npm run db:import-word-lists -- --dry-run
 *
 * A list word missing from `words` (complete-hsk.json lacks ~30 newer words:
 * 点赞, 电商, 充值…) is added from CC-CEDICT, using the reading the list
 * teaches. Existing rows keep their reading; ones whose reading differs from
 * the list are printed so they can be fixed with a migration (see 010).
 * Idempotent: words that left the list lose their level.
 *
 * Run after db:build-vocab, then db:generate-audio for the new words.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";
import { loadEnv } from "./lib/env";
import { normalizePinyin, numericToMarks, tonelessPinyin } from "./lib/word-forms";

loadEnv();

const LEVEL = 5;
const DRY_RUN = process.argv.includes("--dry-run");

interface ListWord { no: number; hanzi: string; pinyin: string; pos: string; english: string }
interface CedictEntry { trad: string; numeric: string; meanings: string[] }

export function loadCedict(): Map<string, CedictEntry[]> {
  const map = new Map<string, CedictEntry[]>();
  for (const line of readFileSync(join(process.cwd(), "data", "sources", "cedict.txt"), "utf-8").split("\n")) {
    const m = line.match(/^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.+)\/\s*$/);
    if (!m) continue;
    const list = map.get(m[2]) ?? [];
    list.push({ trad: m[1], numeric: m[3], meanings: m[4].split("/").map((s) => s.trim()).filter(Boolean) });
    map.set(m[2], list);
  }
  return map;
}

/** The CC-CEDICT readings of `hanzi` that match the list's pinyin, common nouns first. */
export function cedictFor(cedict: Map<string, CedictEntry[]>, hanzi: string, pinyin: string): CedictEntry[] {
  const all = cedict.get(hanzi) ?? [];
  const exact = all.filter((e) => normalizePinyin(numericToMarks(e.numeric)) === normalizePinyin(pinyin));
  const found = exact.length ? exact : all.filter((e) => tonelessPinyin(numericToMarks(e.numeric)) === tonelessPinyin(pinyin));
  // Lowercase readings (pool 池 chí) before proper nouns (surname 池 Chí).
  return found.sort((a, b) => Number(/^[A-Z]/.test(a.numeric)) - Number(/^[A-Z]/.test(b.numeric)));
}

async function main() {
  const list: ListWord[] = JSON.parse(readFileSync(join(process.cwd(), "scripts", "content", "hsk5-list.json"), "utf8"));
  // Polyphones appear once per reading (处 chǔ, 处 chù); `words` has one row each.
  const byHanzi = new Map<string, ListWord[]>();
  for (const w of list) byHanzi.set(w.hanzi, [...(byHanzi.get(w.hanzi) ?? []), w]);
  console.log(`HSK ${LEVEL} list: ${list.length} entries, ${byHanzi.size} distinct words${DRY_RUN ? " (dry run)" : ""}`);

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // A dry run before deploy: add the column inside the rolled-back transaction.
    if (DRY_RUN) await client.query(readFileSync(join(process.cwd(), "scripts", "migrations", "013_hsk5_word_list.sql"), "utf8"));
    const existing = await client.query<{ simplified: string; pinyin: string }>(
      "SELECT simplified, pinyin FROM words WHERE simplified = ANY($1)", [[...byHanzi.keys()]]);
    const have = new Map(existing.rows.map((r) => [r.simplified, r.pinyin]));

    // Readings that differ from the list (fix with a migration, not here).
    for (const [hanzi, entries] of byHanzi) {
      const p = have.get(hanzi);
      if (p && !entries.some((e) => normalizePinyin(e.pinyin) === normalizePinyin(p))) {
        console.log(`  reading differs: ${hanzi}  db ${p}  list ${entries.map((e) => e.pinyin).join(" / ")}`);
      }
    }

    const cedict = loadCedict();
    let added = 0;
    for (const [hanzi, entries] of byHanzi) {
      if (have.has(hanzi)) continue;
      const w = entries[0];
      const ced = cedictFor(cedict, hanzi, w.pinyin);
      if (ced.length === 0) {
        console.log(`  ! not in CC-CEDICT, skipped: ${hanzi} ${w.pinyin}`);
        continue;
      }
      const meanings = [...new Set(ced.flatMap((e) => e.meanings))].slice(0, 8);
      const pinyin = numericToMarks(ced[0].numeric);
      await client.query(
        `INSERT INTO words (simplified, traditional, pinyin, pinyin_numbered, pos, meanings)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)
         ON CONFLICT (simplified) DO NOTHING`,
        [hanzi, ced[0].trad, pinyin, ced[0].numeric, JSON.stringify(w.pos ? [w.pos] : []), JSON.stringify(meanings)],
      );
      console.log(`  + ${hanzi} ${pinyin} — ${meanings.slice(0, 2).join("; ")}`);
      added++;
    }

    const cleared = await client.query(
      "UPDATE words SET hsk2025_level = NULL WHERE hsk2025_level = $1 AND NOT simplified = ANY($2)",
      [LEVEL, [...byHanzi.keys()]]);
    const set = await client.query(
      "UPDATE words SET hsk2025_level = $1 WHERE simplified = ANY($2) AND hsk2025_level IS DISTINCT FROM $1",
      [LEVEL, [...byHanzi.keys()]]);
    const total = await client.query("SELECT count(*)::int AS n FROM words WHERE hsk2025_level = $1", [LEVEL]);

    await client.query(DRY_RUN ? "ROLLBACK" : "COMMIT");
    console.log(`✓ ${added} words added, ${set.rowCount} tagged, ${cleared.rowCount} untagged; ` +
      `${total.rows[0].n} words at HSK ${LEVEL}${DRY_RUN ? " — rolled back" : ""}`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1]?.endsWith("06-import-word-lists.ts")) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
