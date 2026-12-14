import type { Metadata, Viewport } from "next";
import { Inter, Outfit, Space_Mono } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-outfit",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-inter",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-space-mono",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://aegis-quant-omega.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: { canonical: "/" },
  title: "AEGIS QUANT — Your Financial Future, Illuminated.",
  description:
    "AEGIS QUANT pairs high-speed copy trading with institutional-grade data analysis and transparent wealth management. See the market as a system, not a guess.",
  applicationName: "AEGIS QUANT",
  keywords: [
    "copy trading",
    "quantitative analysis",
    "wealth management",
    "portfolio analytics",
    "fintech",
  ],
  openGraph: {
    title: "AEGIS QUANT — Your Financial Future, Illuminated.",
    description:
      "High-speed copy trading, transparent data analysis, and wealth management built on one system of record.",
    url: "/",
    type: "website",
    siteName: "AEGIS QUANT",
  },
  twitter: {
    card: "summary_large_image",
    title: "AEGIS QUANT — Your Financial Future, Illuminated.",
    description:
      "High-speed copy trading, transparent data analysis, and wealth management built on one system of record.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#e0e8f0",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${inter.variable} ${spaceMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
