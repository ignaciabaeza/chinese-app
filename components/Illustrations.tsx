// Ilustraciones Neón de hihanzi. SVG originales, sin dependencias.
// Los colores van fijos a propósito: son parte del dibujo y no cambian con el tema.
// Los hanzi son texto real y usan la fuente de --font-hanzi.
import type { SVGProps } from "react";

type Props = Omit<SVGProps<SVGSVGElement>, "children" | "viewBox"> & {
  /** Texto alternativo. Pasa "" si el dibujo es decorativo. */
  label?: string;
};

function a11y(label: string) {
  return label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
}

/** Uso: Learn (hero), Sign in. */
export function PainterIllustration({ label = "A student sitting on a stack of books paints the character 你 on a scroll", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 570 440" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <g transform="translate(6 0)">
      <g transform="translate(40 0) rotate(-3 0 420)">
      <rect x="-8" y="44" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="119" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="194" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="269" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="344" width="16" height="70" rx="5" fill="#B9B9B9" /></g>
      <g transform="translate(84 0) rotate(4 0 420)">
      <rect x="-8" y="44" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="119" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="194" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="269" width="16" height="70" rx="5" fill="#B9B9B9" />
      <rect x="-8" y="344" width="16" height="70" rx="5" fill="#B9B9B9" /></g>
      <g transform="translate(24 120) rotate(-150) scale(1)">
      <path d="M0 0C14 -20 52 -22 86 0C52 16 16 14 0 0Z" fill="#B9B9B9" />
      <path d="M6 0H66" stroke="#E9E9E9" strokeWidth="2.5" fill="none" /></g>
      <g transform="translate(26 118) rotate(160) scale(0.9)">
      <path d="M0 0C14 -20 52 -22 86 0C52 16 16 14 0 0Z" fill="#B9B9B9" />
      <path d="M6 0H66" stroke="#E9E9E9" strokeWidth="2.5" fill="none" /></g>
      <g transform="translate(108 90) rotate(-35) scale(1)">
      <path d="M0 0C14 -20 52 -22 86 0C52 16 16 14 0 0Z" fill="#B9B9B9" />
      <path d="M6 0H66" stroke="#E9E9E9" strokeWidth="2.5" fill="none" /></g>
      <g transform="translate(108 95) rotate(15) scale(0.9)">
      <path d="M0 0C14 -20 52 -22 86 0C52 16 16 14 0 0Z" fill="#B9B9B9" />
      <path d="M6 0H66" stroke="#E9E9E9" strokeWidth="2.5" fill="none" /></g>
      <g transform="translate(28 268) rotate(170) scale(0.8)">
      <path d="M0 0C14 -20 52 -22 86 0C52 16 16 14 0 0Z" fill="#B9B9B9" />
      <path d="M6 0H66" stroke="#E9E9E9" strokeWidth="2.5" fill="none" /></g>
      <g transform="translate(100 40) rotate(-70) scale(0.8)">
      <path d="M0 0C14 -20 52 -22 86 0C52 16 16 14 0 0Z" fill="#B9B9B9" />
      <path d="M6 0H66" stroke="#E9E9E9" strokeWidth="2.5" fill="none" /></g></g>
      <g transform="rotate(3 430 230)">
      <rect x="318" y="46" width="222" height="330" rx="10" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" />
      <rect x="304" y="34" width="250" height="20" rx="10" fill="#EC704B" stroke="#222222" strokeWidth="4.5" />
      <rect x="304" y="366" width="250" height="20" rx="10" fill="#EC704B" stroke="#222222" strokeWidth="4.5" />
      <text x="430" y="274" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="188" fill="#222222">你</text>
      <rect x="486" y="318" width="32" height="32" rx="5" fill="#EC704B" />
      <text x="502" y="342" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="22" fill="#FFFFFF">学</text></g>
      <rect x="66" y="392" width="186" height="28" rx="6" fill="#EC704B" stroke="#222222" strokeWidth="4.5" />
      <path d="M84 396v20" fill="none" stroke="#222222" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="80" y="364" width="160" height="28" rx="6" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" />
      <path d="M98 368v20" fill="none" stroke="#222222" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="72" y="336" width="172" height="28" rx="6" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" />
      <path d="M90 340v20" fill="none" stroke="#222222" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M166 318C206 314 246 310 262 318C270 340 264 370 262 398" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="43.0" />
      <path d="M166 318C206 314 246 310 262 318C270 340 264 370 262 398" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="34" />
      <path d="M244 400H281C300 400 308 410 306 420H244Z" fill="#222222" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M150 320C186 326 214 322 226 330C230 350 216 376 210 398" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="43.0" />
      <path d="M150 320C186 326 214 322 226 330C230 350 216 376 210 398" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="34" />
      <path d="M192 400H229C248 400 256 410 254 420H192Z" fill="#222222" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M154 190V214" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="29.0" />
      <path d="M154 190V214" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="20" />
      <path d="M112 338C108 290 106 262 102 238C108 218 128 210 142 208C150 218 164 218 172 208C190 210 202 218 208 234C204 262 196 300 196 338C172 346 134 346 112 338Z" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M100 270C92 284 90 298 100 312C116 322 140 318 160 314" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="33.0" />
      <path d="M100 270C92 284 90 298 100 312C116 322 140 318 160 314" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="24" />
      <path d="M96 232C86 246 80 262 78 274C90 284 104 286 114 284C120 268 120 250 116 238Z" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M212 260C236 270 256 254 284 218" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="33.0" />
      <path d="M212 260C236 270 256 254 284 218" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="24" />
      <path d="M194 226C212 232 226 244 232 252C228 268 218 276 208 280C196 270 190 258 190 246Z" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(292 210) rotate(40)">
      <rect x="-6" y="-84" width="12" height="150" rx="6" fill="#EC704B" stroke="#222222" strokeWidth="4" />
      <path d="M-9 -84H9C11 -106 4 -116 0 -128C-4 -116 -11 -106 -9 -84Z" fill="#222222" /></g>
      <path d="M279 210l14 -9M284 220l15 -8" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="15.0" />
      <path d="M279 210l14 -9M284 220l15 -8" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="8" />
      <g transform="translate(160 148)">
      <circle cx="-6" cy="-58" r="19" fill="#222222" />
      <path d="M-40 6C-48 -44 -16 -52 4 -50C34 -48 46 -22 38 8Z" fill="#222222" />
      <path d="M-31 -12C-31 -40 31 -40 31 -12C33 14 24 36 2 37C-21 37 -33 14 -31 -12Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-34 -4C-34 -42 -6 -44 4 -43C26 -42 37 -28 35 -4C24 -8 12 -18 8 -28C-2 -14 -20 -8 -34 -4Z" fill="#222222" />
      <circle cx="-6" cy="0" r="3.4" fill="#222222" />
      <circle cx="19" cy="0" r="3.4" fill="#222222" />
      <path d="M-12 -10q6 -5 11 -1M14 -11q6 -4 11 1" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 3l3 9h-5" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-3 20q10 9 20 -1" fill="none" stroke="#222222" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></g>
      <path d="M10 420H556" fill="none" stroke="#222222" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Uso: Practice: Review. */
export function CardsIllustration({ label = "Hand holding three word cards", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 250 216" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <g transform="translate(66 104) rotate(-16)">
      <rect x="-44" y="-62" width="88" height="122" rx="12" fill="#DCF57A" stroke="#222222" strokeWidth="4.5" />
      <text x="0" y="20" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="54" fill="#222222">谢</text></g>
      <g transform="translate(118 104) rotate(-2)">
      <rect x="-44" y="-62" width="88" height="122" rx="12" fill="#EC704B" stroke="#222222" strokeWidth="4.5" />
      <text x="0" y="20" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="54" fill="#222222">你</text></g>
      <g transform="translate(170 104) rotate(13)">
      <rect x="-44" y="-62" width="88" height="122" rx="12" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" />
      <text x="0" y="20" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="54" fill="#222222">复</text></g>
      <path d="M236 222C226 194 214 180 196 170" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="39.0" />
      <path d="M236 222C226 194 214 180 196 170" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="30" />
      <path d="M192 166l-20 -10M188 176l-24 -4M188 186l-20 2" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="17.6" />
      <path d="M192 166l-20 -10M188 176l-24 -4M188 186l-20 2" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="10" />
    </svg>
  );
}

/** Uso: Practice: Flashcards. Una tarjeta con el hanzi y otra con su pinyin, y la flecha de dar vuelta. */
export function FlipCardsIllustration({ label = "Two flashcards: the character 学 and its pinyin xué", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 240 216" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <path d="M72 50C96 14 144 14 168 50" fill="none" stroke="#222222" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M154 46L168 50L170 35" fill="none" stroke="#222222" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(76 152) rotate(-10)">
      <rect x="-46" y="-72" width="92" height="140" rx="12" fill="#DCF57A" stroke="#222222" strokeWidth="4.5" />
      <text x="0" y="8" textAnchor="middle" fontFamily="var(--font-montserrat), sans-serif" fontWeight="700" fontSize="30" fill="#222222">xué</text></g>
      <g transform="translate(164 152) rotate(9)">
      <rect x="-46" y="-72" width="92" height="140" rx="12" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" />
      <text x="0" y="18" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="62" fill="#222222">学</text></g>
    </svg>
  );
}

/** Uso: Practice: Writing. */
export function BrushIllustration({ label = "Hand painting the character 永 with a brush", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 260 216" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <rect x="18" y="24" width="150" height="150" rx="14" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" />
      <path d="M93 30V168M24 99H162" stroke="#B9B9B9" strokeWidth="3" strokeDasharray="7 7" fill="none" />
      <text x="93" y="142" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="118" fill="#222222">永</text>
      <g transform="translate(178 104) rotate(38)">
      <rect x="-7" y="-84" width="14" height="124" rx="7" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" />
      <path d="M-9 38H9C11 58 5 70 0 80C-5 70 -11 58 -9 38Z" fill="#222222" /></g>
      <path d="M262 220C250 180 232 158 206 128" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="39.0" />
      <path d="M262 220C250 180 232 158 206 128" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="30" />
      <path d="M204 124l-22 -12M198 134l-26 -8M196 146l-22 -2" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="17.6" />
      <path d="M204 124l-22 -12M198 134l-26 -8M196 146l-22 -2" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="10" />
    </svg>
  );
}

/** Uso: Listening, tarjeta de repaso. */
export function ListenIllustration({ label = "Student wearing headphones", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 240 216" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <g transform="translate(120 6)">
      <g transform="translate(0 62)">
      <path d="M-42 58C-54 10 -50 -50 2 -50C50 -50 52 8 44 58C30 66 -28 66 -42 58Z" fill="#222222" /></g>
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="29.0" />
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="20" />
      <path d="M-84 210C-84 150 -64 128 -24 122C-12 136 14 136 26 122C64 128 84 150 84 210Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(0 62)">
      <path d="M-31 -12C-31 -40 31 -40 31 -12C33 14 24 36 2 37C-21 37 -33 14 -31 -12Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-36 2C-38 -44 40 -44 36 2C34 -12 30 -20 26 -22H-24C-30 -18 -34 -10 -36 2Z" fill="#222222" />
      <circle cx="-12" cy="0" r="3.4" fill="#222222" />
      <circle cx="13" cy="0" r="3.4" fill="#222222" />
      <path d="M-18 -10q6 -5 11 -1M8 -11q6 -4 11 1" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1 3l3 9h-5" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-9 20q10 9 20 -1" fill="none" stroke="#222222" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></g>
      <path d="M-42 58C-46 -6 46 -6 42 58" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="15" />
      <path d="M-42 58C-46 -6 46 -6 42 58" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#EC704B" strokeWidth="7" />
      <rect x="-54" y="48" width="20" height="36" rx="10" fill="#EC704B" stroke="#222222" strokeWidth="4.5" />
      <rect x="34" y="48" width="20" height="36" rx="10" fill="#EC704B" stroke="#222222" strokeWidth="4.5" />
      <path d="M70 50q10 16 0 32M86 40q18 26 0 52M-70 50q-10 16 0 32M-86 40q-18 26 0 52" fill="none" stroke="#222222" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  );
}

/** Uso: Shadowing, lección. */
export function SpeakIllustration({ label = "Student speaking Chinese out loud", char = "好", style, ...props }: Props & { /** Hanzi del globo de texto. */ char?: string }) {
  return (
    <svg viewBox="0 0 240 216" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <g transform="translate(84 6)">
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="29.0" />
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="20" />
      <path d="M-84 210C-84 150 -64 128 -24 122C-12 136 14 136 26 122C64 128 84 150 84 210Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(0 62)">
      <path d="M-31 -12C-31 -40 31 -40 31 -12C33 14 24 36 2 37C-21 37 -33 14 -31 -12Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-36 -6C-42 -34 -26 -52 2 -50C20 -58 44 -40 36 -6C32 -14 30 -22 24 -26C6 -20 -14 -22 -24 -28C-30 -22 -32 -14 -36 -6Z" fill="#222222" />
      <circle cx="-4" cy="0" r="3.4" fill="#222222" />
      <circle cx="21" cy="0" r="3.4" fill="#222222" />
      <path d="M-10 -10q6 -5 11 -1M16 -11q6 -4 11 1" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 3l3 9h-5" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="9" cy="22" rx="8" ry="7" fill="#222222" /></g></g>
      <path d="M150 22H214C226 22 232 30 232 40V74C232 86 226 92 214 92H176L152 110L156 92C144 92 138 86 138 74V40C138 30 144 22 150 22Z" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="185" y="76" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="50" fill="#222222">{char}</text>
    </svg>
  );
}

/** Uso: Me, repaso terminado. */
export function WaveIllustration({ label = "Student waving hello", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 230 226" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <g transform="translate(96 22)">
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="29.0" />
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="20" />
      <path d="M-84 210C-84 150 -64 128 -24 122C-12 136 14 136 26 122C64 128 84 150 84 210Z" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(0 62)">
      <circle cx="-6" cy="-58" r="19" fill="#222222" />
      <path d="M-40 6C-48 -44 -16 -52 4 -50C34 -48 46 -22 38 8Z" fill="#222222" />
      <path d="M-31 -12C-31 -40 31 -40 31 -12C33 14 24 36 2 37C-21 37 -33 14 -31 -12Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-34 -4C-34 -42 -6 -44 4 -43C26 -42 37 -28 35 -4C24 -8 12 -18 8 -28C-2 -14 -20 -8 -34 -4Z" fill="#222222" />
      <circle cx="-8" cy="0" r="3.4" fill="#222222" />
      <circle cx="17" cy="0" r="3.4" fill="#222222" />
      <path d="M-14 -10q6 -5 11 -1M12 -11q6 -4 11 1" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 3l3 9h-5" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-5 20q10 9 20 -1" fill="none" stroke="#222222" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></g>
      <path d="M66 168C100 160 112 128 104 84" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="33.0" />
      <path d="M66 168C100 160 112 128 104 84" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="24" />
      <path d="M104 78l-9 -20M106 76l0 -24M110 78l10 -19" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="15.0" />
      <path d="M104 78l-9 -20M106 76l0 -24M110 78l10 -19" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="8" />
      <path d="M44 140L50 136C72 144 84 160 86 178C80 192 66 198 54 196Z" fill="#AB93E0" />
      <path d="M50 136C72 144 84 160 86 178C80 192 66 198 54 196" fill="none" stroke="#222222" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  );
}

/** Uso: Library. */
export function ReaderIllustration({ label = "Student reading a Chinese book", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 240 216" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <g transform="translate(120 12)">
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="29.0" />
      <path d="M0 84V118" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="20" />
      <path d="M-84 210C-84 150 -64 128 -24 122C-12 136 14 136 26 122C64 128 84 150 84 210Z" fill="#EC704B" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <g transform="translate(0 62)">
      <path d="M-31 -12C-31 -40 31 -40 31 -12C33 14 24 36 2 37C-21 37 -33 14 -31 -12Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-36 -6C-42 -34 -26 -52 2 -50C20 -58 44 -40 36 -6C32 -14 30 -22 24 -26C6 -20 -14 -22 -24 -28C-30 -22 -32 -14 -36 -6Z" fill="#222222" />
      <circle cx="-12" cy="0" r="3.4" fill="#222222" />
      <circle cx="13" cy="0" r="3.4" fill="#222222" />
      <path d="M-18 -10q6 -5 11 -1M8 -11q6 -4 11 1" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1 3l3 9h-5" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-9 20q10 9 20 -1" fill="none" stroke="#222222" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></g>
      <path d="M-74 150C-50 138 -22 140 0 154C22 140 50 138 74 150V214H-74Z" fill="#DCF57A" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M0 154V214" fill="none" stroke="#222222" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-92 206C-96 190 -86 180 -70 178" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="29.0" />
      <path d="M-92 206C-96 190 -86 180 -70 178" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="20" />
      <path d="M92 206C96 190 86 180 70 178" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="29.0" />
      <path d="M92 206C96 190 86 180 70 178" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="20" />
      <text x="-37" y="196" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="34" fill="#222222">书</text>
      <path d="M18 168q18 -8 40 -2M18 184q18 -8 40 -2" fill="none" stroke="#222222" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  );
}

/** Uso: Estado vacío. */
export function TeaIllustration({ label = "Steaming cup of tea", style, ...props }: Props) {
  return (
    <svg viewBox="0 0 240 216" {...a11y(label)} style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }} {...props}>
      <g transform="translate(0 8)">
      <path d="M86 62q-12 -14 0 -28q12 -14 0 -28M120 56q-12 -14 0 -28q12 -14 0 -28M154 62q-12 -14 0 -28q12 -14 0 -28" fill="none" stroke="#8E8E8E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M178 104C216 96 222 146 172 152" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#222222" strokeWidth="23.0" />
      <path d="M178 104C216 96 222 146 172 152" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FFFFFF" strokeWidth="14" />
      <path d="M54 82H186C188 138 166 182 120 182C74 182 52 138 54 82Z" fill="#AB93E0" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="120" y="152" textAnchor="middle" fontFamily="var(--font-noto-serif-sc), serif" fontWeight="700" fontSize="56" fill="#222222">茶</text>
      <path d="M36 186H204C196 204 182 206 168 206H72C58 206 44 204 36 186Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" /></g>
    </svg>
  );
}
