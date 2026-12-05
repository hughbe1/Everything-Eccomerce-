// Product structured data (schema.org/Product). No aggregateRating: we have no reviews.
import type { Product } from "@/lib/catalog";
import { brand } from "@/lib/brand";

/** Absolute URL when NEXT_PUBLIC_SITE_URL is set (needed for rich results), else a root-relative path. */
export function siteUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

export function ProductJsonLd({ product }: { product: Product }) {
  const prices = product.variants.map((v) => v.pricePence);
  const low = Math.min(...prices, product.pricePence);
  const high = Math.max(...prices, product.pricePence);
  const url = siteUrl(`/products/${product.handle}`);
  // Mock catalog has no stock levels yet; switch to the Medusa inventory status when the backend lands.
  const availability = "https://schema.org/InStock";

  const offers =
    low === high
      ? { "@type": "Offer", price: (low / 100).toFixed(2), priceCurrency: brand.currency, availability, url }
      : {
          "@type": "AggregateOffer",
          lowPrice: (low / 100).toFixed(2),
          highPrice: (high / 100).toFixed(2),
          offerCount: product.variants.length,
          priceCurrency: brand.currency,
          availability,
          url,
        };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: siteUrl(product.image.src),
    sku: product.id,
    brand: { "@type": "Brand", name: brand.name },
    offers: { ...offers, itemCondition: "https://schema.org/NewCondition" },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
    />
  );
}
