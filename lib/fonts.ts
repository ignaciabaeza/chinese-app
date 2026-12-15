import { Montserrat, Orelega_One, Raleway } from "next/font/google";

// Latin faces are self-hosted with next/font.
export const orelega = Orelega_One({ weight: "400", subsets: ["latin"], variable: "--font-orelega", display: "swap" });
export const raleway = Raleway({ subsets: ["latin", "latin-ext"], variable: "--font-raleway", display: "swap" });
// Pinyin only: Raleway and Orelega One have no ǎ ǐ ǒ ǔ ǚ.
export const montserrat = Montserrat({ subsets: ["latin", "latin-ext"], variable: "--font-montserrat", display: "swap" });

// The Chinese faces (Noto Serif SC 700, Ma Shan Zheng) are NOT loaded with
// next/font: it downloads every one of their ~100 unicode-range slices at
// build time, which times out. They come from the Google Fonts stylesheet
// in app/layout.tsx (the browser fetches only the slices a page uses), and
// --font-noto-serif-sc / --font-ma-shan-zheng are set in globals.css.
export const CJK_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@700&family=Ma+Shan+Zheng&display=swap";

// On <html className={fontVariables}>.
export const fontVariables = [orelega, raleway, montserrat].map((f) => f.variable).join(" ");
