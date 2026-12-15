import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { getSegmentPinyin, getText, getUserKnowledgeMap, type Segment } from "@/lib/reader";
import ReaderView from "./ReaderView";
import { Arrow } from "@/components/ui";
import { BackLink } from "@/components/BackLink";

export const dynamic = "force-dynamic";

async function getUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get("hanyu_token")?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  return payload?.userId ?? null;
}

export default async function TextPage({
  params,
}: {
  params: Promise<{ textId: string }>;
}) {
  const { textId } = await params;
  const id = parseInt(textId, 10);
  if (!Number.isFinite(id)) notFound();

  const userId = await getUserId();
  const text = await getText(id, userId);
  if (!text) notFound();

  // Build the knowledge map only if the user is signed in.
  const segments: Segment[] = Array.isArray(text.segments) ? text.segments : [];
  const pinyin = await getSegmentPinyin(segments);
  let knowledge: Record<number, string> = {};
  if (userId) {
    const wordIds = Array.from(new Set(segments.filter((s) => s.w).map((s) => s.w!)));
    const map = await getUserKnowledgeMap(userId, wordIds);
    knowledge = Object.fromEntries(map.entries());
  }

  return (
    <div className="mx-auto max-w-[760px] md:max-w-none space-y-5 animate-fade-up">
      <div>
        <BackLink fallback="/reader" className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-bold text-ink-soft">
          <span className="rotate-180"><Arrow size={16} /></span> Back
        </BackLink>
        <h1 lang="zh-CN" className="mt-1 break-words font-hanzi text-[28px] font-bold leading-snug sm:text-[36px]">
          {text.title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[14px] font-semibold text-ink-soft">
          {text.hsk_level != null && <span className="rounded-full bg-lime px-3 py-1 text-[13px] font-bold text-on-color">HSK {text.hsk_level}</span>}
          <span>{text.body.length} chars · {segments.filter((s) => !s.p).length} tokens</span>
        </div>
      </div>

      <ReaderView segments={segments} pinyin={pinyin} initialKnowledge={knowledge} signedIn={Boolean(userId)} />
    </div>
  );
}
