import Link from "next/link";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { listTexts } from "@/lib/reader";
import PasteImporter from "./PasteImporter";
import { ReaderIllustration } from "@/components/Illustrations";

export const dynamic = "force-dynamic";

async function getUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get("hanyu_token")?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  return payload?.userId ?? null;
}

export default async function ReaderListPage() {
  const userId = await getUserId();
  const texts = await listTexts(userId);

  const shared = texts.filter((t) => t.user_id === null);
  const mine = texts.filter((t) => t.user_id !== null);

  // Group shared texts by source
  const sourceGroups = new Map<string, typeof shared>();
  for (const t of shared) {
    const key = t.source ?? "other";
    const arr = sourceGroups.get(key) ?? [];
    arr.push(t);
    sourceGroups.set(key, arr);
  }
  const SOURCE_LABELS: Record<string, string> = {
    "hsk1-book": "HSK 1 lessons",
    "hsk2-book": "HSK 2 lessons",
    "hsk3-book": "HSK 3 lessons",
    "hsk4-book": "HSK 4 lessons",
  };

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 animate-fade-up md:gap-8">
      <section className="relative grid items-end overflow-hidden rounded-card bg-lilac px-6 pt-6 text-on-color md:grid-cols-2 md:rounded-hero md:px-10 md:pt-10">
        <div className="pb-6 md:self-center md:pb-10">
          <h1 className="font-display text-[36px] leading-[1.1] md:text-[56px]">Reader</h1>
          <p className="mt-2 text-[16px] font-semibold md:text-[18px]">
            {shared.length} authored texts {userId ? `· ${mine.length} of yours` : ""}
          </p>
        </div>
        <div className="mx-auto hidden w-full max-w-[300px] md:block"><ReaderIllustration label="" /></div>
      </section>

      {userId && <PasteImporter />}
      {!userId && (
        <div className="rounded-tile bg-surface p-5 text-[15px] text-ink-soft">
          <Link href="/auth" className="font-bold text-lilac underline underline-offset-4">Sign in</Link> to paste in your own texts and track knowledge state per word.
        </div>
      )}

      {mine.length > 0 && (
        <section>
          <SectionHeader chinese="我的文本" english="Your texts" />
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {mine.map((t) => <TextRow key={t.id} text={t} />)}
          </ul>
        </section>
      )}

      {Array.from(sourceGroups.entries()).map(([source, texts]) => (
        <section key={source}>
          <SectionHeader chinese="教材" english={SOURCE_LABELS[source] ?? source} />
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {texts.map((t) => <TextRow key={t.id} text={t} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SectionHeader({ chinese, english }: { chinese: string; english: string }) {
  return (
    <h2 className="mb-3 flex flex-wrap items-baseline gap-3">
      <span lang="zh-CN" className="font-hanzi text-[22px] font-bold text-lime">{chinese}</span>
      <span className="font-display text-[22px] leading-tight md:text-[26px]">{english}</span>
    </h2>
  );
}

function TextRow({ text }: { text: { id: number; title: string; preview: string; hsk_level: number | null; source: string | null } }) {
  return (
    <li>
      <Link href={`/reader/${text.id}`} className="flex h-full items-start gap-3 rounded-tile bg-surface p-5 hover:bg-line">
        <div className="min-w-0 flex-1">
          <p lang="zh-CN" className="break-words font-hanzi text-[18px] font-bold text-ink">{text.title}</p>
          <p lang="zh-CN" className="mt-1 line-clamp-1 font-hanzi text-[14px] text-ink-soft">{text.preview}…</p>
        </div>
        {text.hsk_level && (
          <span className="flex-none rounded-full bg-lime px-3 py-1 text-[13px] font-bold text-on-color">HSK {text.hsk_level}</span>
        )}
      </Link>
    </li>
  );
}
