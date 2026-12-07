import type { Metadata } from "next";
import { Inter, Tenor_Sans } from "next/font/google";
import { brand } from "@/lib/brand";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ConsentBanner } from "@/components/ConsentBanner";
import { Pixels } from "@/components/Pixels";
import { Suspense } from "react";
import { siteOrigin } from "@/lib/site";
import "./globals.css";

const display = Tenor_Sans({ variable: "--font-display", subsets: ["latin"], weight: "400" });
const body = Inter({ variable: "--font-body", subsets: ["latin"], weight: ["300", "400", "500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: `${brand.name} · ${brand.tagline}`, template: `%s · ${brand.name}` },
  description: "22 momme mulberry silk sleep sets, gift-boxed and dispatched from UK stock.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${display.variable} ${body.variable}`}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <CartProvider>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <ConsentBanner />
          <Suspense fallback={null}>
            <Pixels />
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
