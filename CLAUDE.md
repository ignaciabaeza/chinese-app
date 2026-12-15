@AGENTS.md

---

# 汉语学习 — Chinese Learning App

A mobile-first HSK learning app built around the official **HSK Standard Course** curriculum (Beijing Language and Culture University Press). Lessons are the primary unit; vocabulary, grammar points, characters, dialogues, and exercises hang off each lesson. Includes spaced-repetition flashcards and mock exams, with progress sync via PostgreSQL.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.4.2 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v4 + CSS custom properties |
| Database | PostgreSQL via `pg` (node-postgres) |
| Auth | JWT (jsonwebtoken) in httpOnly cookies |
| Passwords | bcryptjs (12 rounds) |
| React | 19.2.4 |

### Critical Next.js 16 differences from earlier versions
- `cookies()` is **async** — must `await cookies()`
- `params` in route segments is a **Promise**
- `viewport` must be a **separate export** (`export const viewport: Viewport`), not inside `metadata`
- GET route handlers are dynamic by default
- Middleware file is `proxy.ts` (not `middleware.ts`)
- Read `node_modules/next/dist/docs/` before touching routing, middleware, or server APIs

### Tailwind CSS v4 differences
- No `tailwind.config.js` — configuration lives in CSS via `@theme {}` block
- Import with `@import "tailwindcss"` (not `@tailwind base/components/utilities`)
- Custom tokens defined in `@theme {}` are available as Tailwind utility classes

---

## Architecture Overview

**Content is static; user state is in Postgres.**

- **Lesson content** (vocabulary, dialogues, grammar, characters, exercises, culture notes) lives as JSON files under `data/hsk{N}/lessons/{M}.json` — the source of truth. Each level has an `index.ts` that combines authored lessons with stubs. `lib/content.ts` is the entry point for JSON lookups.
- **Derived DB content:** `npm run db:import-lessons` (scripts/05) copies the JSON into `lessons` / `lesson_dialogues` / `dialogue_lines` / `lesson_words` (course stepper) and `texts` (reader). `words` / `sentences` / `characters` come from the open-data pipeline (scripts 01–03: HSK lists, CC-CEDICT, Tatoeba, makemeahanzi).
- **One study method: Leitner boxes** (`lib/leitner.ts` server, rules in `lib/leitner-rules.ts`) over `cards` + `review_log`. Box 0 = never studied; boxes 1–5 are due again 1/2/4/8/16 local days later. "Know it" on a due card moves it up one box (box 5 stays, next check in 30 days); "Know it" on a card that isn't due yet changes nothing; "Don't know" sends it to box 1, due again today. **The UI never says "box N"**: boxes are shown by name from `BOX_NAMES` / `boxName()` in `lib/leitner-rules.ts` (New, Learning, Familiar, Known, Strong, Mastered); the guide calls them "stages". Card types: `recognition`, `listening`, `writing`, one card per (user, word or custom deck word, type). Everything that grades moves these boxes: /review, /writing, /flashcards drill (recognition), the /listening tone drill (listening). Every Practice page can be scoped to an HSK level (`LevelTabs` / the pages' own tabs, `?level=N` on the APIs) or to one of the user's decks (`DeckPicker`, `?deck=ID`; the deck wins). Dictation levels go by `sentences.max_hsk_level`; sentence audio covers HSK 1–2 and the 4–18 character HSK 3–5 sentences. Decks also take a pasted list ("Paste a list" on the deck editor: `lib/deck-bulk.ts` parser + `bulkAddCards()`, `POST /api/decks/[id]/cards/bulk` with a preview step). Signed-out users can browse but nothing is saved. The old FSRS columns on `cards` (state, stability, …) are unused since migration 012.
- **"Today" is per-user local time:** `users.timezone` (reported by the browser via `POST /api/auth/timezone` from `AuthProvider`); use `getUserDay(userId)` from `lib/user-time.ts` for anything daily (new-card quota, reviewed today, streak). Never use `date_trunc('day', NOW())` — the server is UTC.

Content source: HSK Standard Course textbooks (PDFs in `/Users/ignaciabaeza/Documents/chino/hsk1/…hsk4/`). Each lesson mirrors the book's 8 sections — Warm-up, Text (4 situational dialogues + new words), Notes (grammar with pattern tables), Exercises, Pinyin/Pronunciation, Characters (strokes + single-component chars + radicals), Application (pair/group work), Culture (every 5 lessons).

---

## Design System

**Aesthetic: "Neón"** (redesign 2026-12-15, spec in `public/design/hihanzi-neon/REDISENO.md`, screens in `…/pantallas/*.png`; that folder is not committed). Dark only: charcoal page, light ink, lilac / orange / lime blocks with flat illustrations (`components/Illustrations.tsx`).

**Fonts** (`lib/fonts.ts`, loaded in `app/layout.tsx`): Orelega One 400 (`font-display`: titles and big figures), Raleway 500–700 (`font-sans`: UI, lining numbers), Montserrat 600 (`font-pinyin`: **all** pinyin, so "nǐ hǎo", "lǜ" render in one font), Noto Serif SC 700 (`font-hanzi`: hanzi, put `lang="zh-CN"` on them), Ma Shan Zheng (`font-logo`: the logo only). The Latin three come from next/font; the two CJK fonts load from a Google Fonts `<link>` (`CJK_FONTS_HREF`) because next/font timed out downloading their slices.

**Colour tokens** (`app/globals.css`, `@theme inline` → Tailwind classes): `bg-paper #222222` (page), `bg-surface #2E2E2E` (cards), `bg-line #4A4A4A` (borders, empty tracks), `text-ink #ECECEC` / `bg-ink` (light panels), `text-ink-soft #B4B4B4`, `bg-lilac #AB93E0` (main button, primary), `bg-orange #EC704B`, `bg-lime #DCF57A` (active tab, success), `bg-white`, and `text-on-color #222222` for **any text on lilac, orange, lime or white**. Radii: `rounded-tile` 24px, `rounded-card` 28px, `rounded-hero` 36px; buttons, fields, tabs and chips are pills. The old variable names (`--accent-gold`, `--seal`, `--wave`, `--paper-2`…) still exist as aliases of these values; use the classes in new code.

**Base pieces** (`components/ui.tsx`): `Button` / `ButtonLink` (54 px pills, tones lilac / orange / lime / dark / quiet), `Arrow`, `StepProgress`, `StudyTopBar` (close + progress), `StudyShell` (study frame: full-page colour + centred column, 560 px, review 680), `Segmented`, `GoalRing`, `MasteryRings`, `Streak`, `CheckIcon` / `CrossIcon`, `EmptyState` (lime, "All caught up"), `ErrorState` (light, "Try again"), `SkeletonCard`. `components/StudyScreens.tsx`: `Notice` (one line + icon), `SessionFinished` (lime 好! screen), `SignedOutStudy`. Practice tiles: `components/PracticeTiles.tsx`.

**Rules:** solid colours only (user's rule): no `rgba()` / alpha colours, no `opacity` below 1 (except show/hide animations), no gradients, no shadows of any kind; disabled things use `filter: var(--dim-filter)` (`button:disabled` gets it). Right / wrong answers always carry an icon (`CheckIcon` / `CrossIcon`), never colour alone. Touch targets ≥ 44 px, visible lime focus ring (`:focus-visible`). Colour transitions 150 ms, card flip 250 ms, `prefers-reduced-motion` respected. Illustrations sit on the bottom edge of an `overflow-hidden` card, only on lilac / orange / lime / white / light backgrounds; decorative ones get `label=""`.

---

## Project Structure

```
chinese_app/
├── app/
│   ├── page.tsx                  # Learn (home): level picker, Continue card, lesson path
│   ├── me/                       # Stats (due, stages, coverage, weakest words) + account
│   ├── auth/                     # Login / register
│   ├── course/                   # Course tab: levels → lessons → guided LessonStepper
│   ├── workbook/                 # HSK 2 workbook quiz (components/HSK2Quiz.jsx + data/quizData.js)
│   ├── practice/page.tsx         # Practice tab hub
│   ├── review/                   # Leitner review (recognition + listening cards), HSK 1–5 level tabs
│   ├── writing/                  # Leitner stroke-order cards (HanziWriter)
│   ├── listening/                # Dictation + tone drills
│   ├── shadowing/                # Words with audio by HSK level: listen / record / compare
│   ├── flashcards/               # Shuffled deck + user-made decks (decks/[id] editor); drill answers move boxes
│   ├── library/page.tsx          # Library tab hub
│   ├── vocab/                    # Dictionary (DB words) + word detail
│   ├── reader/                   # Tap-to-read texts + paste importer
│   ├── grammar/                  # Grammar points + sentence scramble
│   └── api/                      # auth/*, review/*, dashboard, cards, lessons/*, flashcards, …
├── components/                   # Navigation (5 tabs), AuthProvider, ui.tsx (Neón pieces), Illustrations, drills, …
├── data/hsk{1,2,3,4}/            # Authored lesson JSON + registries
├── lib/
│   ├── leitner.ts                # Leitner seeding, queue, grading (row-locked), stats
│   ├── leitner-rules.ts          # Box intervals + nextBox() (isomorphic)
│   ├── dashboard.ts              # Dashboard aggregation
│   ├── user-time.ts              # getUserDay(): user's local "today"
│   ├── review-client.ts          # Client submitGrade() — throws a user-facing message on failure
│   ├── rate-limit.ts             # In-memory auth rate limiter
│   ├── content.ts / types.ts     # JSON lesson content lookups + content types
│   └── auth.ts / db.ts           # JWT + bcrypt helpers; pg pool
└── scripts/                      # Data pipeline 01–06, migrations/, deploy.sh, auto-deploy.sh,
                                  # backup.sh, harden.sh, setup.sh
```

**Navigation** (`components/Navigation.tsx`) has five tabs — Learn (`/`), Lessons (`/course`, also lights for `/workbook`), Practice, Library, Me (`/me`: stats + account). Phones get a fixed 68 px bottom tab bar (active tab lime; the layout pads `main` for it), md+ shows the tabs in the top bar (active tab in a light pill). Study routes (`isStudyRoute()`: lessons, /writing, /listening, /shadowing) show **no** navigation (/review keeps it, by request), only their own `StudyTopBar`; `/auth` shows the logo only. Each tool keeps its own URL; a tab's `match` prefixes decide when it's highlighted. New tools go into a hub page (`/practice` tiles in `components/PracticeTiles.tsx`, `/library`), not into the nav. Learn = level picker, streak + daily-goal ring, the Practice tiles (desktop), a "Continue" card for the first unfinished authored lesson (`GET /api/lessons/[level]/progress`) and a Lessons card linking to the selected level's list (`/course/N`) and to all levels (`/course`).

**Source PDFs** (not in repo): `/Users/ignaciabaeza/Documents/chino/hsk{1,2,3,4}/HSK-N-Textbook.pdf` and `…Workbook.pdf`. HSK 4 ships as 4A and 4B.

---

## Content Model (lib/types.ts)

All types live in `lib/types.ts`. The lesson JSON files are typed against these.

```ts
type HSKLevel = 1 | 2 | 3 | 4 | 5 | 6;
type Bilingual = { hanzi: string; pinyin?: string; english: string };

interface Word { id: string; hanzi: string; pinyin: string; pos: string; english: string; traditional?: string; }
interface ProperNoun { id: string; hanzi: string; pinyin: string; english: string; }
interface DialogueLine { speaker: string; hanzi: string; pinyin: string; english?: string; }
interface Text { situationNumber: number; title: Bilingual; audioRef?: string; dialogue: DialogueLine[]; newWords: Word[]; properNouns?: ProperNoun[]; }
interface PatternTable { columns: string[]; rows: string[][]; }
interface GrammarPoint { id: string; number: number; title: Bilingual; explanation: Bilingual; examples?: { hanzi; pinyin; english? }[]; patternTable?: PatternTable; }
interface Exercise { number: number; type: "role_play" | "answer_questions" | "describe_pictures" | "fill_blanks" | "match" | "listening_choice"; prompt: Bilingual; items?: { hanzi?; pinyin?; english?; blank? }[]; }
interface PinyinDrill { number: number; title: Bilingual; explanation?: Bilingual; syllables?: string[]; subRules?: { rule: Bilingual; examples: { pinyin; english? }[] }[]; }
interface Stroke { name: { hanzi; pinyin; english }; shape: string; examples: { hanzi; pinyin; english }[]; }
interface CharacterTaught { id: string; hanzi: string; pinyin: string; meaning: string; etymology?: string; strokeCount?: number; }
interface CharacterSection { strokes?: Stroke[]; singleComponentChars?: CharacterTaught[]; radicals?: { hanzi; pinyin; english; examples: string[] }[]; }
interface ClassroomExpression { hanzi: string; pinyin: string; english: string; }
interface CultureNote { title: Bilingual; body: string; }
interface Saying { hanzi: string; pinyin: string; english: string; meaning: string; }

interface Lesson {
  id: string;              // e.g. "hsk1-3", "hsk2-5"
  level: HSKLevel;
  number: number;
  title: Bilingual;
  theme?: string;
  warmUp?: WarmUp;
  texts?: Text[];
  notes?: GrammarPoint[];
  exercises?: Exercise[];
  pinyinSection?: { drills: PinyinDrill[] };
  characters?: CharacterSection;
  application?: { prompt: Bilingual; activities?: string[] };
  saying?: Saying;        // HSK 3+: one 俗语 per lesson
  culture?: CultureNote;
  classroomExpressions?: ClassroomExpression[];  // HSK 1 lessons 1–2 only
  stub?: boolean;          // true for lessons that only have title + theme + word hints
}
```

**Content state (current):**
- HSK 1 and HSK 2: all 15 + 15 lessons authored and **all original** (2026-10-21) — same official word lists and grammar topics per lesson as the HSK Standard Course books (grammar ids unchanged), new dialogues with a recurring cast (安娜, 马克, 王明, 刘老师, 小美), culture notes in HSK 1 L5/L10/L15 and HSK 2 L5/L10/L15. Official per-lesson word lists: `scripts/content/hsk{1,2}-vocab.json`.
- **Still textbook-derived:** the `/workbook` page (`data/quizData.js` questions + `public/hsk2/images/` illustrations from the HSK 2 workbook).
- HSK 3: all 20 lessons authored (original, same cast; 6–20 added 2026-12-15). Culture notes in L5/L10/L15/L20. Official per-lesson list `scripts/content/hsk3-vocab.json` (transcribed from the textbook glossary, cross-checked against the 300-word HSK 3 list; the book's 13 starred extra words are `optional`, textbook character names are left out). HSK 3 lessons also have a `saying` (俗语) shown in the Practice step. From lesson 11 the book's 4th situation is a short prose text.
- HSK 4: all 20 lessons authored (original, same cast; 9–20 added 2026-12-15), titles from the book. Official per-lesson list `scripts/content/hsk4-vocab.json` (4上 glossary for 1–10, 4下 glossary for 11–20, ~30 words each; textbook character names left out; the book's starred extra words and grammar-point words not in the glossary — 并 L4, 再说 L5, 既 L7, 什么的 L14, 除此以外/叫作 L18, 总的来说/在于 L19 — are `optional`; the 4下 旧字新词 appendix is not included). Each HSK 4 lesson has **5** situations: 4 dialogues + a short prose text (lines with speaker `""`). Culture notes in L5/L10/L15/L20. Proper nouns are listed once per lesson (first text that uses them).
- HSK 5: **word list only, no course lessons** (no textbook). The list is the New HSK (2025 syllabus) level 5 list, 1600 entries / 1595 distinct words, transcribed from the user's PDF into `scripts/content/hsk5-list.json`. It goes into `words.hsk2025_level` (migration 013) via `npm run db:import-word-lists` (scripts/06), which also adds the ~30 list words missing from complete-hsk.json (点赞, 电商, 充值…) from CC-CEDICT with the list's reading. Existing rows keep their reading: polyphones read differently in the list (行 háng, 好 hào, 看 kān, 量 liàng…) still have one row with the earlier-level reading.
- HSK 6: not started.
- **Study system covers HSK 1–5:** `STUDY_LEVELS` in `lib/leitner-rules.ts`. A word's study level is `wordLevelSql()` in `lib/leitner.ts`: its HSK 2.0 level if 1–4 (`HSK2_LIST_TOP`), else its `hsk2025_level`. So a word on both lists counts once, at its HSK 2.0 level, and HSK 5 = the 2025 list minus the ~70 words already in HSK 2.0 1–4. The study list is `STUDY_WORD_SQL` (a study level **or** any course `lesson_words` word); a level filter (`studyLevelSql`) is that level's words plus its lessons' words. Used by Leitner seeding/queue, flashcards, the listening tone drill and dashboard coverage. "HSK N" badges on study pages come from `badgeLevelSql()` (study level, else HSK 2.0 level), selected **as `hsk2_level`** so client types didn't change. Word audio (`04-generate-audio.py`) covers the same words.

**Content lookups** via `lib/content.ts`:
- `getLessonsByLevel(level)` — full Lesson[] for a level
- `getLessonSummaries(level)` — lightweight `LessonSummary[]` for list pages
- `getLesson(level, number)` — single Lesson or undefined
- `getAllWords(level)` — flat Word[] with lessonNumber attached (for vocabulary library)
- `getAllGrammar(level)` — GrammarPoint[] with lessonNumber + lessonTitle
- `getAllCharacters(level)` — taught characters with lessonNumber
- `getTotalLessonCount()` — count of authored (non-stub) lessons across all levels

---

## Data Model (Postgres)

Schema lives in `scripts/migrations/` (001 baseline → 013). Key tables:

| Table | Purpose |
|---|---|
| `users` | id (UUID text), email (lowercased, unique), password_hash, **timezone** (IANA, default `'UTC'`) |
| `words` / `sentences` / `sentence_words` / `characters` | Open-data vocabulary, example sentences, stroke data. `hsk2_level` = HSK 2.0 list, `hsk3_level` = HSK 3.0 (2021) band, `hsk2025_level` = New HSK (2025) list, only level 5 imported |
| `cards` | Leitner state per (user_id, word_id or deck_card_id, card_type): box (0–5), due, reps, lapses, last_review. `deck_card_id` = a custom word in a user deck |
| `review_log` | One row per grade (card_id, rating 1–4, reviewed_at, elapsed_ms) — source for streaks and "reviewed today" |
| `lessons` / `lesson_dialogues` / `dialogue_lines` / `lesson_words` | Course stepper content (imported from JSON) |
| `lesson_progress` | Per-user completed stepper steps |
| `texts` | Reader texts (lessons + user-pasted) |
| `user_decks` / `user_deck_cards` | User-made /flashcards decks; a card is a dictionary word (`word_id`) or a custom word (`simplified` + `meaning`, optional `pinyin`). Studied with the same Leitner boxes |
| `exercises` / `exercise_attempts` | Orphaned: from the removed DB-backed workbook (migration 007, not in repo). Still holds data; no code reads it |

`card_progress` and `study_sessions` (the old SM-2 system) were dropped in migration 008.

---

## Auth System

- **Rate limiting:** `lib/rate-limit.ts` is an in-memory fixed-window limiter (valid because PM2 runs a single fork-mode process). Login: 20/15 min per IP + 10/15 min per email; register: 5/hour per IP. Client IP comes from nginx's `X-Real-IP`; `npm start` binds to `127.0.0.1` so the header can't be spoofed by hitting :3000 directly.
- **Emails** are normalized with `normalizeEmail()` (trim + lowercase); lookups use `lower(email)` so legacy mixed-case rows still match. Passwords: min 8 chars.

- JWT stored in an `httpOnly`, `SameSite: lax` cookie named `hanyu_token` (30-day expiry)
- Cookie is set/deleted on `NextResponse` objects: `response.cookies.set(...)` / `response.cookies.delete(...)`
- Cookie is read synchronously from `NextRequest`: `request.cookies.get(COOKIE_NAME)?.value`
- `lib/auth.ts` exports: `signToken`, `verifyToken`, `getAuthFromRequest`, `hashPassword`, `comparePassword`, `COOKIE_NAME`, `COOKIE_MAX_AGE`
- `components/AuthProvider.tsx` provides a React context (`useAuth()`) with `{ user, loading, login, register, logout }`
- On mount, `AuthProvider` fetches `/api/auth/me` to restore session state

---

## Pages & Routes

| Tab | Paths |
|---|---|
| Learn | `/` |
| Me | `/me` |
| Course | `/course`, `/course/[level]`, `/course/[level]/lesson/[number]`, `/workbook` |
| Practice | `/practice` (hub), `/review`, `/writing`, `/listening`, `/shadowing`, `/flashcards`, `/flashcards/decks/[id]` — `?deck=ID` scopes review/writing/listening/flashcards to a user deck |
| Library | `/library` (hub), `/vocab`, `/vocab/[word]`, `/reader`, `/reader/[textId]`, `/grammar`, `/grammar/[gpId]`, `/guide` (static how-to; box intervals come from `lib/leitner-rules.ts`) |
| — | `/auth` |

**Grading contract:** `POST /api/review/grade` takes `{ cardId, rating }` or `{ wordId | deckCardId, cardType, rating }` (rating 1 = Don't know, 3 = Know it) and returns the box move `{ from, to, moved, due }`; 409 if the same card was graded < 2 s ago (double tap — client treats as saved), 404 for someone else's card, 500 on DB failure. Pages must not advance or count a card until `submitGrade()` resolves.

---

## Mobile Design

- Viewport meta set in `layout.tsx` via `export const viewport: Viewport` (Next.js 16 requirement)
- `maximumScale: 1` prevents double-tap zoom on iOS
- Navigation: `md:` breakpoint — desktop tabs in the top bar; phones a bottom tab bar (see Navigation above)
- All grids use responsive Tailwind classes (`grid-cols-1 sm:grid-cols-2`, etc.)

---

## Environment Variables

```env
DATABASE_URL="postgresql://user:password@host:5432/dbname?schema=public"
JWT_SECRET="generate with: openssl rand -base64 32"
```

---

## First-Time Setup

```bash
# 1. Install dependencies
npm install

# 2. Fill in .env with real values

# 3. Apply DB schema. Either run setup.sh on EC2 (which creates the schema directly
#    and pre-records all migrations as already applied), or apply migrations manually
#    in order:
for m in scripts/migrations/*.sql; do psql $DATABASE_URL -f "$m"; done

# 4. Run dev server. Locally, DATABASE_URL points at localhost:5433, an SSH
#    tunnel to the PRODUCTION database — open it first in another terminal:
npm run db:tunnel
npm run dev
```

**HSK 5 word list:** after the deploy that applies migration 013, on the server run `npm run db:import-word-lists` (add `-- --dry-run` first to see what it adds and which readings differ), then `npm run db:generate-audio` for the new words' MP3s.

**Deploys:** `scripts/deploy.sh` detects pending migrations under `scripts/migrations/`, takes a `pg_dump` backup to `/var/backups/chinese-app/`, briefly stops the app, applies them all in **one transaction** (`psql -1`), records each in `schema_migrations`, and restarts. deploy.sh builds into `.next-build` (via `NEXT_DIST_DIR`, read in `next.config.ts`) while the live app keeps serving `.next`, then swaps and health-checks; build/migration/health failures roll back to the previous commit. It also installs `/etc/cron.d/chinese-app-backup` (nightly `scripts/backup.sh`, optional S3 copy via `/etc/chinese-app-backup.env`). **Deploys are pull-based:** CI (`.github/workflows/deploy.yml`, job `check`) only runs `tsc --noEmit`; the server's `chinese-app-autodeploy.timer` runs `scripts/auto-deploy.sh` every 2 min, which deploys a new `origin/main` commit once its `check` run succeeded (a failed deploy is skipped until the next push). Logs: `journalctl -u chinese-app-autodeploy`. Server hardening (fail2ban, sshd, nginx) lives in idempotent `scripts/harden.sh`.

---

## Adding a New Lesson

**Content must be original** (the app will be sold): keep the official HSK word list and grammar topics, but write new dialogues, explanations, examples and exercises — never copy the textbook. Validate lessons with `python3 scripts/content/validate_lesson.py data/hsk{1,2,3,4}/lessons/N.json` (official words all present and used in their situation, characters limited to vocabulary learned up to that lesson, pinyin matches the hanzi; "tones differ" warnings are usually legit sandhi/neutral tones). Needs `pip3 install pypinyin`. pypinyin's phrase dictionary gives false "pinyin mismatch" errors on correct text (打的 dǎdī, 都会 dū, 了 liǎo next to some characters, 还给 huán, 落了 là): reword the sentence rather than write wrong pinyin. After deploying, on the server run `npm run db:import-lessons`, then `npm run db:generate-audio`, then restart the app so the new MP3s are served.

The lesson page is a stepper: Listen → Read → Vocab → Grammar → **Practice** (exercises, pronunciation, characters, application, culture from the JSON; `PracticeStep.tsx`) → Done. Exercise conventions: `fill_blanks` items put the answer in `blank`; `match` items are "question — answer" in hanzi/pinyin/english.

1. Read the source pages from the corresponding HSK textbook PDF.
2. Create `data/hsk{N}/lessons/{M}.json` matching the `Lesson` type. Use an existing lesson (HSK 2 Lesson 3 is a good reference — it has every section) as a template.
3. In `data/hsk{N}/index.ts`, add the `import` and append to `REAL_LESSONS`. Remove the lesson's entry from `STUBS` if it was previously stubbed.
4. Run `npx tsc --noEmit` to verify the JSON satisfies the type.
5. The lesson list page and detail page pick it up automatically.

**Tips when authoring:**
- Stable IDs matter for SRS. Use `hsk{N}_{lessonNumber}_{slug}` for words, `hsk{N}_{lessonNumber}_g_{slug}` for grammar points, `hsk{N}_{lessonNumber}_c_{slug}` for characters.
- The renderer skips absent sections — partial JSON is OK during authoring.
- For HSK 2+, each lesson has **4** dialogue situations, not 3 (HSK 1 has 3). HSK 3 and 4 have 20 lessons; HSK 4 has 5 situations per lesson. Earlier levels count as learned vocabulary for the validator.
- HSK 1 Lessons 1–2 use `classroomExpressions` (a special section) and have no `notes`/grammar.
- Culture notes appear in lessons 5, 10, and 15 of each level.

---

## Adding a New HSK Level

1. Create `data/hsk{N}/` with `index.ts` (clone HSK 2's) and `lessons/`.
2. Author lessons as JSON files.
3. In `lib/content.ts`, import the new index and slot it into `LESSONS_BY_LEVEL` and `SUMMARIES_BY_LEVEL`.
4. Update the `LEVELS` array in `app/course/page.tsx` if you want vocab-count / class-hours metadata for the level card.

---

## Key Patterns & Gotchas

- **Polyphonic words:** `words` has one row per simplified form, so each word gets ONE reading. `02-build-vocab-db.ts` picks it with `scripts/lib/word-forms.ts`: the pinyin the lessons / official HSK lists teach, else `scripts/content/word-readings.json` (generated by `gen-word-readings.cjs` from pinyin-pro + curated overrides — edit the OVERRIDES there, not the JSON), never complete-hsk.json's `forms[0]` (often a surname or archaic reading). Fixing existing rows needs a migration (see 010), not just a rebuild.
- **Polyphone audio:** word audio is edge-tts of the bare character, which reads some polyphones alone in another reading (长 zhǎng, 着 zhāo). Those words use committed MP3s in `public/audio-fixed/words/` from `scripts/content/gen-word-audio.py` (texts in `word-audio-overrides.json`, e.g. 长 → 常); `04-generate-audio.py` points them there, existing rows need a migration (see 011). Same voice + same text gives identical audio, so a reading can be checked by comparing against a single-reading homophone.
- **Database client:** `lib/db.ts` exports a `pg` connection pool singleton stored on `globalThis` to survive Next.js hot reloads. Use `pool.query(sql, params)` for simple queries; `pool.connect()` + manual `BEGIN/COMMIT/ROLLBACK` for transactions.
- **BIGINT columns:** `pg` returns PostgreSQL BIGINT as a string. Always wrap with `Number(...)` before returning JSON — do NOT use JS `BigInt`.
- **Column naming:** Postgres returns snake_case; the Leitner/dashboard code passes snake_case straight through to the client types.
- **IDs:** generated with `randomUUID()` from Node.js built-in `crypto` module for DB rows. For lesson content, IDs are hand-chosen stable slugs (see "Adding a New Lesson").
- **Auth in route handlers:** use `getAuthFromRequest(request)` — reads cookie synchronously from `NextRequest`.
- **Setting cookies:** only possible on `NextResponse`, not returned from `request`.
- **`"use client"` boundary:** `AuthProvider`, `Navigation`, all page components are client components; API routes and `lib/db.ts` / `lib/auth.ts` are server-only. `lib/content.ts` and `lib/types.ts` are isomorphic (no `"use client"` needed).
- **JSON imports:** `tsconfig.json` has `resolveJsonModule: true`. Lesson JSON files are imported directly: `import lesson3 from "./lessons/3.json"`.
- **Async route params:** in Next.js 16, route segment params are a Promise. `LessonPage` does `const { level, number } = await params;`.
- **Stub lessons render cleanly:** lessons marked `stub: true` show a small "Outline" notice + the word-hint chips from the warm-up array. Do not render any other section for stub lessons.
- **Back / close controls go back:** use `BackLink` (or `useGoBack`) from `components/BackLink.tsx` with a fallback route, never a fixed `Link`; `StudyTopBar`'s `closeHref` is that fallback. `NavHistoryTracker` (layout) keeps the tab's in-app page stack in sessionStorage. The lesson step is kept in `?step=` (history.replaceState) so coming back reopens it.
- **Double-tap guards:** grading pages guard with a `useRef` flag, not state — two taps in the same tick both see stale state.
- **No server components reading cookies directly** — auth is handled entirely in API routes + client context.
