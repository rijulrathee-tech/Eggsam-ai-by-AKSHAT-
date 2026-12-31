import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Akshsam AI — Smart Indian Exam Prep (JEE, NEET, CBSE, UPSC, GATE)",
  description: "AI-powered exam preparation for Indian students. Real-time YouTube video analysis, PYQ generation, instant notes, homework photo solver, and AI tutor chat.",
  keywords: ["JEE", "NEET", "CBSE", "UPSC", "GATE", "exam prep", "AI tutor", "PYQ", "video analysis", "study notes"],
  authors: [{ name: "Akshsam AI" }],
  creator: "Akshsam AI",
  publisher: "Akshsam AI",
  robots: "index, follow",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://aksham-ai.netlify.app",
    title: "Akshsam AI — Smart Indian Exam Prep",
    description: "Ace JEE, NEET, CBSE, UPSC, GATE with AI. YouTube analysis, PYQs, notes, homework solver.",
    siteName: "Akshsam AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "Akshsam AI — Smart Indian Exam Prep",
    description: "AI-powered exam preparation for JEE, NEET, CBSE, UPSC, GATE.",
  },
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#020617" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4046633623241372"
          crossOrigin="anonymous"
          strategy="lazyOnload"
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}