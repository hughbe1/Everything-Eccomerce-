import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = siteOrigin();
  // Staging and preview deploys set NEXT_PUBLIC_SITE_URL to their own host; block indexing unless it's the live site.
  const live = process.env.NEXT_PUBLIC_ALLOW_INDEXING !== "false";
  return {
    rules: live
      ? { userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/thank-you"] }
      : { userAgent: "*", disallow: "/" },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
