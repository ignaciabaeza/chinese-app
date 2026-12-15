"use client";

/**
 * /flashcards/decks/[id] — edit one of the user's own flashcard decks:
 * rename/delete it, add dictionary words (search by hanzi, pinyin or
 * English), custom words or a pasted list (BulkPaste), and remove cards. Studying happens on
 * /flashcards?deck=ID.
 */

import { useCallback, useEffect, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { CardsIllustration } from "@/components/Illustrations";
import { Notice } from "@/components/StudyScreens";
import { Arrow, Button, ButtonLink, CheckIcon, CrossIcon, EmptyState, SkeletonCard } from "@/components/ui";

interface DeckCard {
  id: number;
  word_id: number | null;
  simplified: string;
  pinyin: string;
  meanings: string[];
  hsk2_level: number | null;
  custom: boolean;
}

interface Deck {
  id: number;
  name: string;
  cards: DeckCard[];
}

interface SearchResult {
  id: number;
  simplified: string;
  pinyin: string;
  meanings: string[];
  hsk2_level: number | null;
}

const LINK = "inline-flex min-h-[44px] items-center gap-1 text-[15px] font-bold text-lilac";
const SECTION_TITLE = "font-display text-[22px]";

export default function DeckEditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();

  const [deck, setDeck] = useState<Deck | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch(`/api/decks/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (res.status === 404) throw new Error("Deck not found.");
        if (!res.ok) throw new Error(`Couldn't load the deck (${res.status}).`);
        const data: Deck = await res.json();
        if (!cancelled) setDeck(data);
      })
      .catch((e: Error) => { if (!cancelled) setLoadError(e.message); });
    return () => { cancelled = true; };
  }, [user, id]);

  /** POST a card; returns false (and shows the error) on failure. */
  const addCard = useCallback(async (payload: { wordId: number } | { simplified: string; pinyin: string; meaning: string }) => {
    setError(null);
    try {
      const res = await fetch(`/api/decks/${encodeURIComponent(id)}/cards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Couldn't add the word (${res.status}).`);
      setDeck((d) => (d ? { ...d, cards: [data.card, ...d.cards] } : d));
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }, [id]);

  async function removeCard(cardId: number) {
    setError(null);
    const res = await fetch(`/api/decks/${encodeURIComponent(id)}/cards/${cardId}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) { setError("Couldn't remove the word — try again."); return; }
    setDeck((d) => (d ? { ...d, cards: d.cards.filter((c) => c.id !== cardId) } : d));
  }

  async function rename(name: string) {
    setError(null);
    const res = await fetch(`/api/decks/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    }).catch(() => null);
    if (!res?.ok) {
      const data = await res?.json().catch(() => ({}));
      setError(data?.error || "Couldn't rename the deck — try again.");
      return false;
    }
    setDeck((d) => (d ? { ...d, name: name.trim() } : d));
    return true;
  }

  async function remove() {
    if (!deck || !window.confirm(`Delete “${deck.name}” and its ${deck.cards.length} word${deck.cards.length === 1 ? "" : "s"}?`)) return;
    const res = await fetch(`/api/decks/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) { setError("Couldn't delete the deck — try again."); return; }
    router.replace("/flashcards");
  }

  if (loading) return null;

  if (!user) {
    return (
      <div className="mx-auto max-w-[680px] md:max-w-none animate-fade-up">
        <EmptyState
          title="Your decks"
          text="Sign in to edit your decks."
          picture={<CardsIllustration label="" />}
          action={<ButtonLink href="/auth" tone="dark" className="!min-h-[48px]">Sign in <Arrow /></ButtonLink>}
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-[680px] md:max-w-none space-y-4 animate-fade-up">
        <Notice kind="error">{loadError}</Notice>
        <BackLink fallback="/flashcards" className={LINK}><span className="rotate-180"><Arrow size={16} /></span> Back</BackLink>
      </div>
    );
  }

  if (!deck) return <div className="mx-auto max-w-[680px] md:max-w-none"><SkeletonCard lines={3} /></div>;
  const inDeck = new Set(deck.cards.flatMap((c) => (c.word_id != null ? [c.word_id] : [])));

  return (
    <div className="mx-auto max-w-[680px] md:max-w-none space-y-6 animate-fade-up">
      <Header deck={deck} onRename={rename} onDelete={remove} />

      {error && <Notice kind="error">{error}</Notice>}

      <WordSearch inDeck={inDeck} onAdd={(wordId) => addCard({ wordId })} />
      <BulkPaste
        deckId={id}
        onAdded={(cards) => setDeck((d) => (d ? { ...d, cards: [...cards, ...d.cards] } : d))}
      />
      <CustomWordForm onAdd={addCard} />

      <section className="space-y-3">
        <h2 className={SECTION_TITLE}>In this deck · {deck.cards.length}</h2>
        {deck.cards.length === 0 ? (
          <EmptyState
            title="No words yet"
            text="Search above to add some."
            picture={<CardsIllustration label="" />}
          />
        ) : (
          <ul className="space-y-2">
            {deck.cards.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-tile bg-surface px-4 py-3">
                <span lang="zh-CN" className="shrink-0 font-hanzi text-[24px] font-bold text-ink">{c.simplified}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-pinyin text-[15px] font-semibold text-lilac">
                    {c.pinyin}{c.custom && <span className="ml-2 rounded-full bg-paper px-2 py-0.5 font-sans text-[12px] font-bold text-ink-soft">custom</span>}
                  </p>
                  <p className="truncate text-[14px] font-medium text-ink">{c.meanings.slice(0, 2).join("; ")}</p>
                </div>
                <button
                  onClick={() => void removeCard(c.id)}
                  aria-label={`Remove ${c.simplified}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-line text-ink"
                >
                  <CrossIcon size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ─── Header: name, rename, study, delete ─────────────────────────────────────

function Header({ deck, onRename, onDelete }: {
  deck: Deck;
  onRename: (name: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(deck.name);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (await onRename(name)) setEditing(false);
  }

  return (
    <div className="space-y-4">
      <BackLink fallback="/flashcards" className={LINK}><span className="rotate-180"><Arrow size={16} /></span> Back</BackLink>
      {editing ? (
        <form onSubmit={save} className="flex flex-wrap gap-2">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            aria-label="Deck name"
            className="input-parchment min-h-[48px] min-w-0 flex-1"
          />
          <Button type="submit" className="!min-h-[48px]">Save</Button>
          <button type="button" onClick={() => { setEditing(false); setName(deck.name); }} className="min-h-[48px] px-3 text-[15px] font-bold text-ink-soft">
            Cancel
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h1 className="min-w-0 flex-1 break-words font-display text-[36px] leading-tight md:text-[48px]">{deck.name}</h1>
          <button onClick={() => setEditing(true)} className="min-h-[44px] text-[15px] font-bold text-ink-soft">Rename</button>
          <button onClick={onDelete} className="inline-flex min-h-[44px] items-center gap-1 text-[15px] font-bold text-orange"><CrossIcon size={14} />Delete</button>
        </div>
      )}
      {deck.cards.length > 0 ? (
        <ButtonLink href={`/flashcards?deck=${deck.id}`} className="w-full">
          Study this deck · {deck.cards.length} word{deck.cards.length === 1 ? "" : "s"} <Arrow />
        </ButtonLink>
      ) : null}
    </div>
  );
}

// ─── Dictionary search ───────────────────────────────────────────────────────

function WordSearch({ inDeck, onAdd }: { inDeck: Set<number>; onAdd: (wordId: number) => Promise<boolean> }) {
  const [query, setQuery] = useState("");
  // Results remember which query they answer; older results stay on screen
  // while the next search is in flight.
  const [found, setFound] = useState<{ q: string; results: SearchResult[] }>({ q: "", results: [] });
  const [adding, setAdding] = useState<number | null>(null);
  const q = query.trim();
  const searching = q !== "" && found.q !== q;
  const results = found.results;

  useEffect(() => {
    if (!q) return;
    // Cleanup cancels this search once the query changes (overlapping fetches).
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      let results: SearchResult[] = [];
      try {
        const res = await fetch(`/api/words/search?q=${encodeURIComponent(q)}`);
        if (res.ok) results = (await res.json()).results;
      } catch { /* show "no match" */ }
      if (!cancelled) setFound({ q, results });
    }, 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [q]);

  async function add(wordId: number) {
    if (adding != null) return;
    setAdding(wordId);
    await onAdd(wordId);
    setAdding(null);
  }

  return (
    <section className="space-y-3">
      <h2 className={SECTION_TITLE}>Add words</h2>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 汉字, pinyin (hanyu, hàn yǔ) or English"
        aria-label="Search the dictionary"
        className="input-parchment min-h-[54px] w-full"
      />
      {q && (
        <ul className="max-h-80 space-y-1 overflow-y-auto rounded-tile bg-surface p-2">
          {results.map((w) => {
            const added = inDeck.has(w.id);
            return (
              <li key={w.id} className="flex items-center gap-3 rounded-[16px] px-3 py-2">
                <span lang="zh-CN" className="shrink-0 font-hanzi text-[22px] font-bold text-ink">{w.simplified}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-pinyin text-[15px] font-semibold text-lilac">
                    {w.pinyin}{w.hsk2_level != null && <span className="ml-2 font-sans text-[12px] font-bold text-ink-soft">HSK {w.hsk2_level}</span>}
                  </p>
                  <p className="truncate text-[14px] font-medium text-ink">{w.meanings.slice(0, 2).join("; ")}</p>
                </div>
                <button
                  onClick={() => void add(w.id)}
                  disabled={added || adding != null}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full px-4 text-[14px] font-bold disabled:[filter:none] ${added ? "bg-paper text-lime" : "bg-lilac text-on-color"}`}
                >
                  {added ? <><CheckIcon size={14} />Added</> : adding === w.id ? "Adding…" : "Add"}
                </button>
              </li>
            );
          })}
          {!searching && results.length === 0 && (
            <li className="px-3 py-3 text-center text-[14px] font-medium text-ink-soft">
              No dictionary match — add it as a custom word below.
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

// ─── Custom word ─────────────────────────────────────────────────────────────

function CustomWordForm({ onAdd }: {
  onAdd: (w: { simplified: string; pinyin: string; meaning: string }) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [simplified, setSimplified] = useState("");
  const [pinyin, setPinyin] = useState("");
  const [meaning, setMeaning] = useState("");
  const [saving, setSaving] = useState(false);
  const valid = simplified.trim() !== "" && meaning.trim() !== "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    if (await onAdd({ simplified, pinyin, meaning })) {
      setSimplified(""); setPinyin(""); setMeaning("");
    }
    setSaving(false);
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className={`${LINK} block`}>
        Can&apos;t find a word? Add a custom one <Arrow size={16} />
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-tile bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className={SECTION_TITLE}>Custom word</h2>
        <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] text-[15px] font-bold text-ink-soft">Close</button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input value={simplified} onChange={(e) => setSimplified(e.target.value)} maxLength={40} placeholder="Characters, e.g. 奶茶" aria-label="Characters" lang="zh-CN" className="input-parchment min-h-[50px]" />
        <input value={pinyin} onChange={(e) => setPinyin(e.target.value)} maxLength={120} placeholder="Pinyin (optional), e.g. nǎichá" aria-label="Pinyin" className="input-parchment min-h-[50px] font-pinyin" />
      </div>
      <input value={meaning} onChange={(e) => setMeaning(e.target.value)} maxLength={300} placeholder="Meaning, e.g. milk tea" aria-label="Meaning" className="input-parchment min-h-[50px] w-full" />
      <Button type="submit" disabled={!valid || saving} className="w-full">
        {saving ? "Adding…" : "Add to deck"}
      </Button>
    </form>
  );
}

// ─── Paste a list ────────────────────────────────────────────────────────────

type BulkStatus = "word" | "custom" | "duplicate" | "needs_meaning" | "too_long" | "full";
interface BulkResultItem { hanzi: string; status: BulkStatus; card?: DeckCard }

const BULK_LABEL: Record<BulkStatus, string> = {
  word: "dictionary",
  custom: "custom",
  duplicate: "already in deck",
  needs_meaning: "not in dictionary: add a meaning",
  too_long: "too long",
  full: "deck is full",
};

function BulkPaste({ deckId, onAdded }: { deckId: string; onAdded: (cards: DeckCard[]) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<{ text: string; items: BulkResultItem[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function send(commit: boolean) {
    setBusy(true); setError(null); setDone(null);
    try {
      const res = await fetch(`/api/decks/${encodeURIComponent(deckId)}/cards/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, commit }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Couldn't read the list (${res.status}).`);
      if (commit) {
        onAdded(data.added);
        const skipped = (data.items as BulkResultItem[]).length - data.added.length;
        setDone(`Added ${data.added.length} word${data.added.length === 1 ? "" : "s"}${skipped ? ` · ${skipped} skipped` : ""}.`);
        setText(""); setPreview(null);
      } else {
        setPreview({ text, items: data.items });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className={`${LINK} block`}>
        Paste a list of words <Arrow size={16} />
      </button>
    );
  }

  const fresh = preview && preview.text === text ? preview.items : null;
  const toAdd = fresh?.filter((i) => i.status === "word" || i.status === "custom").length ?? 0;

  return (
    <section className="space-y-3 rounded-tile bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className={SECTION_TITLE}>Paste a list</h2>
        <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] text-[15px] font-bold text-ink-soft">Close</button>
      </div>
      <p className="text-[14px] font-medium text-ink-soft">
        One word per line, or separated by commas. You can also paste rows from Excel or Google Sheets:
        characters · pinyin · meaning. Words in the dictionary only need the characters.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        aria-label="Words to add"
        placeholder={"你好\n谢谢, 再见\n奶茶\tnǎichá\tmilk tea"}
        className="input-parchment w-full !rounded-tile font-hanzi"
      />
      {error && <Notice kind="error">{error}</Notice>}
      {done && <Notice kind="ok">{done}</Notice>}

      {fresh && (
        <ul className="max-h-72 space-y-1 overflow-y-auto rounded-[16px] bg-paper p-2">
          {fresh.map((it, i) => {
            const ok = it.status === "word" || it.status === "custom";
            return (
              <li key={i} className="flex items-center gap-3 px-2 py-1.5">
                <span className={`shrink-0 ${ok ? "text-lime" : "text-orange"}`}>{ok ? <CheckIcon size={14} /> : <CrossIcon size={14} />}</span>
                <span lang="zh-CN" className={`shrink-0 font-hanzi text-[19px] ${ok ? "text-ink" : "text-ink-soft"}`}>{it.hanzi}</span>
                <div className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink-soft">
                  {it.card && <span className="mr-2 font-pinyin font-semibold text-lilac">{it.card.pinyin}</span>}
                  {it.card?.meanings.slice(0, 2).join("; ")}
                </div>
                <span className={`shrink-0 text-[12px] font-bold ${ok ? "text-ink-soft" : "text-orange"}`}>
                  {BULK_LABEL[it.status]}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {fresh ? (
        <Button onClick={() => void send(true)} disabled={busy || toAdd === 0} className="w-full">
          {busy ? "Adding…" : toAdd === 0 ? "Nothing to add" : `Add ${toAdd} word${toAdd === 1 ? "" : "s"}`}
        </Button>
      ) : (
        <Button tone="quiet" onClick={() => void send(false)} disabled={busy || !text.trim()} className="w-full !bg-line">
          {busy ? "Checking…" : "Preview"}
        </Button>
      )}
    </section>
  );
}
