// Parses a pasted word list for "Paste a list" on /flashcards/decks/[id].
// Isomorphic (no DB): lib/decks.ts bulkAddCards() matches the result against
// the dictionary.
//
// Accepted shapes, mixed freely:
//   你好            one word per line
//   你好, 谢谢、再见  words separated by , ， 、 ; ； or spaces
//   奶茶<TAB>nǎichá<TAB>milk tea   rows copied from Excel / Google Sheets
//   奶茶, nǎichá, milk tea         the same with commas
// A row's extra columns are pinyin then meaning; with only one extra column it
// is pinyin when it has tone marks or tone numbers, else the meaning. Leading
// columns without Chinese (a row number) are ignored.

export interface BulkItem {
  hanzi: string;
  pinyin: string;
  meaning: string;
}

/** Max items one paste may hold. */
export const MAX_BULK_ITEMS = 300;

const HAN = /[㐀-鿿豈-﫿]/;
const TONED = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]|[a-zü][1-5]\b/i;

function hanOnlyTokens(cell: string): string[] | null {
  const tokens = cell.split(/\s+/).filter(Boolean);
  return tokens.every((t) => HAN.test(t) && !/[a-z]/i.test(t)) ? tokens : null;
}

export function parseBulkText(text: string): BulkItem[] {
  const items: BulkItem[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let cells: string[] = (line.includes("\t") ? line.split("\t") : line.split(/[,，、;；]/))
      .map((c) => c.trim()).filter(Boolean);
    while (cells.length && !HAN.test(cells[0])) cells.shift();
    if (cells.length === 0) continue;

    // A list of words: every cell is Chinese (possibly several, space-separated).
    if (cells.every((c) => hanOnlyTokens(c))) {
      for (const c of cells) for (const t of hanOnlyTokens(c)!) items.push({ hanzi: t, pinyin: "", meaning: "" });
      continue;
    }

    // "奶茶 nǎichá" / "奶茶 milk tea": a single cell, word then text after a space.
    if (cells.length === 1) {
      const m = /^(\S+)\s+(.+)$/.exec(cells[0]);
      if (m && HAN.test(m[1]) && !HAN.test(m[2])) cells = [m[1], m[2]];
    }

    // One word with columns.
    const [hanzi, ...rest] = cells;
    let pinyin = "";
    let meaning = "";
    if (rest.length >= 2) {
      pinyin = rest[0];
      meaning = rest.slice(1).join(", ");
    } else if (rest.length === 1) {
      if (TONED.test(rest[0]) && !HAN.test(rest[0])) pinyin = rest[0];
      else meaning = rest[0];
    }
    items.push({ hanzi: hanzi.replace(/\s+/g, ""), pinyin, meaning });
  }
  return items;
}
