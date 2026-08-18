import "../styles.css";

import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "AI Interview Copilot — Real-time AI Interview Assistance",
  description:
    "Speak naturally. Whisper transcribes, RAG retrieves your resume, and Groq generates structured answers in under 2 seconds.",
  openGraph: {
    title: "AI Interview Copilot",
    description: "Real-time AI assistance during interviews.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="theme-color" content="#EF2B2D" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
