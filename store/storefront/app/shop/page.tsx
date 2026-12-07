import type { Metadata } from "next";
import { listProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shop mulberry silk",
  description: "22 momme mulberry silk pillowcases, eye masks, scrunchies and the gift-boxed Silk Sleep Set. Dispatched from UK stock.",
  alternates: { canonical: siteUrl("/shop") },
};

export default async function ShopPage() {
  const products = await listProducts();
  return (
    <section className="page">
      <div className="wrap">
        <p className="eyebrow">Shop</p>
        <h1 style={{ fontSize: "clamp(1.8rem, 3.6vw, 2.8rem)", margin: "10px 0 32px" }}>Everything we make, in mulberry silk.</h1>
        {products.length === 0 ? (
          <p className="muted">The shop is being restocked. Please check back soon.</p>
        ) : (
          <div className="range">
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i === 0} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
