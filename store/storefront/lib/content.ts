// Renders A7's markdown in content/ (policies, pages) at build time.
// Rules from content/README.md: skip `internal: true` files, strip <!-- --> notes, and fill every {{PLACEHOLDER}}
// from brand config / env. Unfilled placeholders show as a visible "[to be confirmed: …]" marker; with
// CONTENT_STRICT=true (the launch build) any unfilled placeholder fails the build instead.
import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";
import { cacheLife } from "next/cache";
import { brand } from "@/lib/brand";
import { CART_COOKIE, CART_COOKIE_DAYS } from "@/lib/cart-server";
import { CONSENT_COOKIE } from "@/lib/consent-names";
import { ukDate } from "@/lib/promotion";
import { siteOrigin } from "@/lib/site";

export type ContentSection = "policies" | "pages";

export type ContentDoc = {
  slug: string;
  title: string;
  description: string;
  lastReviewed: string | null;
  draft: boolean;
  html: string;
  unfilled: string[];
};

/** content/ sits at the repo root (two levels up). CONTENT_DIR overrides it for other layouts. */
function contentDir(): string {
  return process.env.CONTENT_DIR ?? path.join(process.cwd(), "..", "..", "content");
}

const env = (k: string) => process.env[k]?.trim() || null;

function placeholderValues(): Record<string, string | null> {
  const support = brand.contact.supportEmail;
  return {
    BRAND_NAME: brand.name,
    DOMAIN: process.env.NEXT_PUBLIC_SITE_URL ? siteOrigin() : null,
    SUPPORT_EMAIL: support,
    PRIVACY_EMAIL: env("NEXT_PUBLIC_PRIVACY_EMAIL") ?? support,
    COMPANY_NUMBER: env("NEXT_PUBLIC_COMPANY_NUMBER"),
    REGISTERED_ADDRESS: env("NEXT_PUBLIC_REGISTERED_ADDRESS"),
    ICO_REGISTRATION_NUMBER: env("NEXT_PUBLIC_ICO_REGISTRATION_NUMBER"),
    PROMO_START: brand.promotion.startsOn ? ukDate(brand.promotion.startsOn) : null,
    PROMO_END: brand.promotion.endsOn ? ukDate(brand.promotion.endsOn) : null,
    // Cookies this storefront actually sets (cookies policy table).
    CART_COOKIE_NAME: CART_COOKIE,
    CART_COOKIE_DURATION: `${CART_COOKIE_DAYS} days`,
    SESSION_COOKIE_NAME: "ef_orders",
    CONSENT_COOKIE_NAME: CONSENT_COOKIE,
    ANALYTICS_COOKIES_TABLE: "We don’t set any analytics cookies at the moment. If we add an analytics tool, it will be listed here first and will only run if you accept analytics cookies.",
    // Cookie names/durations as documented by Meta and TikTok; re-check before launch (pixels are off until ids are set).
    ADVERTISING_COOKIES_TABLE:
      [
        process.env.NEXT_PUBLIC_META_PIXEL_ID ? "_fbp (Meta Pixel, up to 90 days)" : null,
        process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID ? "_ttp (TikTok Pixel, up to 13 months)" : null,
      ]
        .filter(Boolean)
        .join("; ") || "No advertising pixels are switched on at the moment.",
    // Not decided yet (content/README.md lists the owner for each).
    OEKO_TEX_CERT: env("NEXT_PUBLIC_OEKO_TEX_CERT") ?? "Certificate details will appear here once verified.",
  };
}

function parse(raw: string): { meta: Record<string, string>; body: string } {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw };
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { meta, body: m[2] };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function fill(text: string, unfilled: Set<string>, asHtml: boolean): string {
  const values = placeholderValues();
  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, key: string) => {
    const v = values[key];
    if (v) return v;
    unfilled.add(key);
    const label = `[to be confirmed: ${key.toLowerCase().replace(/_/g, " ")}]`;
    return asHtml ? `<mark class="tbc">${esc(label)}</mark>` : label;
  });
}

async function load(section: ContentSection, file: string): Promise<ContentDoc | null> {
  const raw = await readFile(path.join(contentDir(), section, file), "utf8");
  const { meta, body } = parse(raw);
  if (meta.internal === "true") return null;
  const unfilled = new Set<string>();
  const stripped = body.replace(/<!--[\s\S]*?-->/g, "");
  // The page <h1> comes from frontmatter, so drop the body's first "# " heading.
  const withoutH1 = stripped.replace(/^\s*(>[^\n]*\n\s*)?#\s+[^\n]+\n/, (m, quote) => quote ?? "");
  const html = fill(await marked.parse(withoutH1, { async: true, gfm: true }), unfilled, true);
  const doc: ContentDoc = {
    slug: meta.slug || file.replace(/\.md$/, ""),
    title: fill(meta.title ?? file, unfilled, false),
    description: fill(meta.description ?? "", unfilled, false),
    lastReviewed: meta.last_reviewed ?? null,
    draft: meta.status === "draft",
    html,
    unfilled: [...unfilled].sort(),
  };
  if (process.env.CONTENT_STRICT === "true" && doc.unfilled.length) {
    throw new Error(`content/${section}/${file}: unfilled placeholders ${doc.unfilled.join(", ")}`);
  }
  return doc;
}

export async function listContent(section: ContentSection): Promise<ContentDoc[]> {
  "use cache";
  cacheLife("max");
  let files: string[];
  try {
    files = (await readdir(path.join(contentDir(), section))).filter((f) => f.endsWith(".md")).sort();
  } catch {
    console.warn(`[content] ${section}: content/ folder not found (set CONTENT_DIR).`);
    return [];
  }
  const docs = await Promise.all(files.map((f) => load(section, f)));
  return docs.filter((d): d is ContentDoc => d !== null);
}

export async function getContent(section: ContentSection, slug: string): Promise<ContentDoc | undefined> {
  return (await listContent(section)).find((d) => d.slug === slug);
}
