import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [{ url: `${config.siteUrl}/`, changeFrequency: "weekly", priority: 1 }];
  if (config.privacyUrl === "/privacy") pages.push({ url: `${config.siteUrl}/privacy`, changeFrequency: "monthly", priority: 0.2 });
  return pages;
}
