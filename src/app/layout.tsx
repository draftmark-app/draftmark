import type { Metadata } from "next";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const sans = Schibsted_Grotesk({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "latin-ext"],
});

// Runs before the first paint. Follows the system until a theme is chosen.
const THEME_SCRIPT = `(function(){
var root=document.documentElement,dark=matchMedia('(prefers-color-scheme: dark)');
function saved(){try{return localStorage.getItem('theme')}catch(e){}}
function apply(){root.dataset.theme=saved()||(dark.matches?'dark':'light')}
apply();dark.addEventListener('change',apply)})()`;

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://draftmark.app";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Draftmark — Markdown sharing for async collaboration",
    template: "%s | Draftmark",
  },
  description:
    "Share markdown docs with humans and AI agents. Inline comments, reactions, reviews, and a full REST API. No account needed to start.",
  keywords: [
    "markdown sharing",
    "async collaboration",
    "AI agent feedback",
    "code review",
    "document sharing",
    "markdown preview",
    "inline comments",
  ],
  alternates: {
    canonical: "./",
  },
  openGraph: {
    siteName: "Draftmark",
    type: "website",
    title: "Draftmark — Markdown sharing for async collaboration",
    description:
      "Share markdown docs with humans and AI agents. Inline comments, reactions, reviews, and a full REST API. No account needed to start.",
    url: BASE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Draftmark — Markdown sharing for async collaboration",
    description:
      "Share markdown docs with humans and AI agents. Inline comments, reactions, reviews, and a full REST API.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={`${sans.variable} ${mono.variable}`}>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({"@context":"https://schema.org","@type":"WebSite","name":"Draftmark","url":"https://draftmark.app/"}) }} /></body>
    </html>
  );
}
