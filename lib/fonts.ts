import { Ma_Shan_Zheng, Montserrat, Noto_Serif_SC, Orelega_One, Raleway } from "next/font/google";

export const orelega = Orelega_One({ weight: "400", subsets: ["latin"], variable: "--font-orelega", display: "swap" });
export const raleway = Raleway({ subsets: ["latin", "latin-ext"], variable: "--font-raleway", display: "swap" });
// Solo pinyin: Raleway y Orelega One no tienen ǎ ǐ ǒ ǔ ǚ.
export const montserrat = Montserrat({ subsets: ["latin", "latin-ext"], variable: "--font-montserrat", display: "swap" });
// Las fuentes chinas pesan mucho: sin precarga, el navegador baja solo los trozos que usa.
export const notoSerifSC = Noto_Serif_SC({ weight: "700", preload: false, variable: "--font-noto-serif-sc", display: "swap" });
// Solo el logo.
export const maShanZheng = Ma_Shan_Zheng({ weight: "400", preload: false, variable: "--font-ma-shan-zheng", display: "swap" });

// En app/layout.tsx: <html className={fontVariables}>
export const fontVariables = [orelega, raleway, montserrat, notoSerifSC, maShanZheng].map((f) => f.variable).join(" ");
