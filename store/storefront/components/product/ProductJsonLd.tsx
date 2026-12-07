// Product structured data (schema.org/Product). No aggregateRating: we have no reviews.
import type { Product } from "@/lib/catalog";
import { brand } from "@/lib/brand";
import { siteUrl } from "@/lib/site";

export function ProductJsonLd({ product }: { product: Product }) {
  const prices = product.variants.map((v) => v.pricePence);
  const low = Math.min(...prices, product.pricePence);
  const high = Math.max(...prices, product.pricePence);
  const url = siteUrl(`/products/${product.handle}`);
  const availability = product.variants.some((v) => v.inStock) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";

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
    sku: product.variants[0]?.sku ?? product.id,
    ...(product.material ? { material: product.material } : {}),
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
