import type React from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/providers/Providers";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "ResearchHub — Research with clarity", template: "%s | ResearchHub" },
  description:
    "A connected workspace for academic research, peer review, plagiarism analysis and scholarly collaboration.",
  applicationName: "ResearchHub",
  keywords: [
    "academic research",
    "research management",
    "peer review",
    "plagiarism detection",
    "scholarly collaboration",
  ],
  openGraph: {
    type: "website",
    siteName: "ResearchHub",
    title: "ResearchHub — Research with clarity",
    description: "Create, review and collaborate on academic research in one workspace.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ResearchHub",
    description: "Your academic research workspace.",
  },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#111827", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
