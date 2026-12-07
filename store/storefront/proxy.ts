// Real 404 status for unknown product handles. With Cache Components a page streams before it can call
// notFound(), so the status would stay 200 (Next 16 docs: not-found.md). This proxy asks Medusa first and
// rewrites unknown handles with a 404 status; the page then renders the normal not-found UI.
import { readdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";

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

// Policy and page slugs = markdown file names in content/ (A7 keeps slug == file name).
let contentSlugs: Record<string, Set<string>> | null = null;
async function knownContent(section: string): Promise<Set<string> | null> {
  if (!contentSlugs) {
    try {
      const dir = process.env.CONTENT_DIR ?? path.join(process.cwd(), "..", "..", "content");
      const read = async (s: string) => new Set((await readdir(path.join(dir, s))).map((f) => f.replace(/\.md$/, "")));
      contentSlugs = { policies: await read("policies"), pages: await read("pages") };
    } catch {
      return null;
    }
  }
  return contentSlugs[section] ?? null;
}

export async function proxy(request: NextRequest) {
  if (request.method !== "GET") return NextResponse.next();
  const [, section, rawSlug = ""] = request.nextUrl.pathname.split("/");
  const slug = decodeURIComponent(rawSlug);
  const known = section === "products" ? await knownHandles() : await knownContent(section);
  if (known && !known.has(slug)) {
    return NextResponse.rewrite(new URL(`/${section}/__not-found__`, request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/products/:handle", "/policies/:slug", "/pages/:slug"] };
