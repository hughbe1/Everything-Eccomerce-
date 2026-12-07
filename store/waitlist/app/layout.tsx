import type { Metadata, Viewport } from "next";
import { Inter, Tenor_Sans } from "next/font/google";
import { config } from "@/lib/config";
import "./globals.css";

const display = Tenor_Sans({ variable: "--font-display", subsets: ["latin"], weight: "400" });
const body = Inter({ variable: "--font-body", subsets: ["latin"], weight: ["300", "400", "500", "600"] });

const description =
  "22 momme mulberry silk sleep sets, gift-boxed and dispatched from the UK. Join the waitlist for launch on 5 January 2027.";

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: { default: `${config.brandName} · Silk sleep sets, opening 5 January`, template: `%s · ${config.brandName}` },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: config.brandName,
    title: `${config.brandName} · ${config.tagline}`,
    description,
    images: [{ url: "/img/set.jpg", width: 1024, height: 1024, alt: "Silk pillowcase, eye mask and pouch beside a midnight gift box (AI-generated mock-up image)" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1E2A44" },
    { media: "(prefers-color-scheme: dark)", color: "#2B3A5C" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
