// Shared layout for the top-level hub pages (/practice, /library): a title,
// an optional hero (e.g. today's due review), then a grid of large tiles, one
// per tool.

import Link from "next/link";

export interface HubItem {
  href: string;
  hanzi: string;
  title: string;
  sub: string;
  /** Optional badge, e.g. "12 due". Highlighted tiles get the seal accent. */
  badge?: string;
  highlight?: boolean;
}

export default function HubPage({ title, subtitle, items, hero, footer }: {
  title: string;
  subtitle: string;
  items: HubItem[];
  hero?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-up">
      <div>
        <h1 className="text-3xl" style={{ color: "var(--ink)", fontFamily: "Cormorant Garamond, serif", fontWeight: 600 }}>
          {title}
        </h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--ink-soft)", fontFamily: "Spectral, serif" }}>
          {subtitle}
        </p>
      </div>

      {hero}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col gap-2 rounded-2xl p-4"
            style={{
              background: item.highlight ? "var(--seal-tint)" : "var(--paper-3)",
              border: `1.5px solid ${item.highlight ? "var(--seal-line)" : "var(--paper-edge)"}`,
              boxShadow: `0 4px 0 ${item.highlight ? "var(--seal-line)" : "var(--paper-edge)"}`,
              minHeight: 150,
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className="font-display flex items-center justify-center rounded-xl shrink-0"
                style={{ width: 48, height: 48, fontSize: 28, background: item.highlight ? "var(--seal)" : "var(--paper-2)", color: item.highlight ? "var(--paper-3)" : "var(--ink)" }}
              >
                {item.hanzi}
              </span>
              {item.badge && (
                <span className="text-xs rounded-full px-2 py-0.5" style={{ background: "var(--seal)", color: "var(--paper-3)", fontWeight: 600 }}>
                  {item.badge}
                </span>
              )}
            </div>
            <div style={{ color: "var(--ink)", fontFamily: "Cormorant Garamond, serif", fontWeight: 600, fontSize: "1.2rem", lineHeight: 1.2 }}>
              {item.title}
            </div>
            <div className="text-xs" style={{ color: "var(--ink-soft)", fontFamily: "Spectral, serif" }}>
              {item.sub}
            </div>
          </Link>
        ))}
      </div>

      {footer}
    </div>
  );
}
