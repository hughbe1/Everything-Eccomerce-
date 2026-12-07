import type { MetadataRoute } from "next";
import { listProducts } from "@/lib/catalog";
import { listContent } from "@/lib/content";
import { siteOrigin } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteOrigin();
  const [products, policies, pages] = await Promise.all([listProducts(), listContent("policies"), listContent("pages")]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "weekly", priority: 0.9 },
    ...products.map((p) => ({ url: `${base}/products/${p.handle}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...pages.map((d) => ({ url: `${base}/pages/${d.slug}`, lastModified: d.lastReviewed ?? undefined, priority: 0.5 })),
    ...policies.map((d) => ({ url: `${base}/policies/${d.slug}`, lastModified: d.lastReviewed ?? undefined, priority: 0.3 })),
  ];
}
