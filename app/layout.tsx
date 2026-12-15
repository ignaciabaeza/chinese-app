import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navigation from "@/components/Navigation";
import AuthProvider from "@/components/AuthProvider";
import { CJK_FONTS_HREF, fontVariables } from "@/lib/fonts";
import { Suspense } from "react";
import { NavHistoryTracker } from "@/components/BackLink";

export const metadata: Metadata = {
  title: "汉语学习 · Chinese Learning",
  description: "HSK 1–5 course — structured lessons, vocabulary, grammar, characters, and spaced-repetition review.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#222222",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={fontVariables}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={CJK_FONTS_HREF} />
      </head>
      <body className="min-h-screen">
        <AuthProvider>
          <Suspense fallback={null}><NavHistoryTracker /></Suspense>
          <Navigation />
          <main className="w-full px-4 sm:px-6 pt-6 sm:pt-8 pb-28 md:pb-10">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
