/** Absolute URL when NEXT_PUBLIC_SITE_URL is set (needed for canonical tags, sitemap and rich results). */
export function siteUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

export function siteOrigin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
}
