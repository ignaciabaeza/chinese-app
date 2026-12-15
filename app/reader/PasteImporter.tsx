"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Notice } from "@/components/StudyScreens";
import { Button } from "@/components/ui";

export default function PasteImporter() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function submit() {
    setError(null);
    if (!body.trim()) {
      setError("Paste some Chinese text first.");
      return;
    }
    try {
      const res = await fetch("/api/reader/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Import failed (${res.status})`);
        return;
      }
      const { id } = await res.json();
      startTransition(() => {
        router.push(`/reader/${id}`);
      });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-tile border-2 border-dashed border-line text-[16px] font-bold text-ink hover:bg-surface"
      >
        <span aria-hidden="true" className="text-[22px] leading-none">+</span> Paste in a new text
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-card bg-surface p-5">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title (optional)"
        aria-label="Title"
        className="input-parchment min-h-[52px] w-full"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Paste Chinese text here…"
        aria-label="Chinese text"
        aria-invalid={error ? true : undefined}
        rows={8}
        lang="zh-CN"
        className="input-parchment w-full resize-y !rounded-tile py-3 font-hanzi text-[17px]"
      />
      {error && <Notice kind="error">{error}</Notice>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button tone="quiet" onClick={() => { setOpen(false); setTitle(""); setBody(""); setError(null); }}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={pending || !body.trim()}>
          {pending ? "Importing…" : "Import"}
        </Button>
      </div>
    </div>
  );
}
