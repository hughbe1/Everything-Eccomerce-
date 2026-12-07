// Thin client for the Medusa v2 Store API. Server only: the browser never talks to Medusa directly,
// so every price, discount and delivery charge the shopper sees comes from the backend (D-014).
//
// Env (names only, values live in the hosting dashboard):
//   MEDUSA_BACKEND_URL       e.g. http://localhost:9000
//   MEDUSA_PUBLISHABLE_KEY   the "Evenfall storefront (sleep)" key from `npm run keys` (scoped to the `sleep` channel)
import "server-only";

export class MedusaError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
  }
}

export function medusaConfigured(): boolean {
  return Boolean(process.env.MEDUSA_BACKEND_URL && publishableKey());
}

function publishableKey(): string | undefined {
  return process.env.MEDUSA_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY;
}

function baseUrl(): string {
  const url = process.env.MEDUSA_BACKEND_URL;
  if (!url) throw new MedusaError("MEDUSA_BACKEND_URL is not set", 503);
  return url.replace(/\/$/, "");
}

type Init = { method?: "GET" | "POST" | "DELETE"; body?: unknown; query?: Record<string, string | undefined> };

export async function medusa<T>(path: string, init: Init = {}): Promise<T> {
  const key = publishableKey();
  if (!key) throw new MedusaError("MEDUSA_PUBLISHABLE_KEY is not set", 503);
  const url = new URL(baseUrl() + path);
  for (const [k, v] of Object.entries(init.query ?? {})) if (v !== undefined) url.searchParams.set(k, v);

  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      "x-publishable-api-key": key,
      ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const text = await res.text();
  let json: unknown = undefined;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const msg = (json as { message?: string } | undefined)?.message ?? res.statusText;
    throw new MedusaError(`Medusa ${init.method ?? "GET"} ${path} → ${res.status}: ${msg}`, res.status, json);
  }
  return json as T;
}

/** Medusa stores GBP in pounds (e.g. 27.95). The storefront works in integer pence. */
export const toPence = (pounds: number | null | undefined): number => Math.round((pounds ?? 0) * 100);
