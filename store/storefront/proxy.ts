// Real 404 status for unknown product handles. With Cache Components a page streams before it can call
// notFound(), so the status would stay 200 (Next 16 docs: not-found.md). This proxy asks Medusa first and
// rewrites unknown handles with a 404 status; the page then renders the normal not-found UI.
import { NextResponse, type NextRequest } from "next/server";
import bundled from "@/generated/content.json";

const TTL_MS = 5 * 60_000;
let productCache: { handles: Set<string>; at: number } | null = null;

async function knownHandles(): Promise<Set<string> | null> {
  if (productCache && Date.now() - productCache.at < TTL_MS) return productCache.handles;
  const base = process.env.MEDUSA_BACKEND_URL?.replace(/\/$/, "");
  const key = process.env.MEDUSA_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY;
  if (!base || !key) return null;
  try {
    const res = await fetch(`${base}/store/products?fields=handle&limit=200`, {
      headers: { "x-publishable-api-key": key },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return productCache?.handles ?? null;
    const { products } = (await res.json()) as { products: { handle: string }[] };
    productCache = { handles: new Set(products.map((p) => p.handle)), at: Date.now() };
    return productCache.handles;
  } catch {
    return productCache?.handles ?? null; // backend unreachable: don't block the page, let it render
  }
}

// Policy and page slugs = markdown file names in content/ (A7 keeps slug == file name; bundled at build time).
const contentSlugs: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(bundled as Record<string, Record<string, string>>).map(([section, files]) => [
    section,
    new Set(Object.keys(files).map((f) => f.replace(/\.md$/, ""))),
  ]),
);

export async function proxy(request: NextRequest) {
  if (request.method !== "GET") return NextResponse.next();
  const [, section, rawSlug = ""] = request.nextUrl.pathname.split("/");
  const slug = decodeURIComponent(rawSlug);
  const known = section === "products" ? await knownHandles() : (contentSlugs[section] ?? null);
  if (known && !known.has(slug)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/products/:handle", "/policies/:slug", "/pages/:slug"] };
