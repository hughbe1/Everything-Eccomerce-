import "server-only";
import { config } from "./config";
import type { Source, Utm } from "./validate";

export type Signup = {
  email: string;
  consentText: string;
  consentedAt: string;
  source: Source;
  utm: Utm;
};

export type SaveResult = { mode: "supabase" | "mock" };

const hasSupabase = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Masks an email for logs: "jo***@example.com". */
export const mask = (email: string) => email.replace(/^(.{0,2})[^@]*/, "$1***");

/**
 * Inserts into marketing.waitlist through Supabase's REST API with the service key (server only).
 * A repeat sign-up for the same store is ignored, so the reply never reveals whether an email is already on the list.
 */
export async function saveSignup(s: Signup): Promise<SaveResult> {
  const row = {
    store_id: config.storeId,
    pillar: config.pillar,
    email: s.email,
    consent_text: s.consentText,
    consented_at: s.consentedAt,
    source: s.source,
    utm_source: s.utm.utm_source ?? null,
    utm_medium: s.utm.utm_medium ?? null,
    utm_campaign: s.utm.utm_campaign ?? null,
    utm_content: s.utm.utm_content ?? null,
    utm_term: s.utm.utm_term ?? null,
  };

  if (!hasSupabase()) {
    // Mock mode: runs before the owner's Supabase project exists. Email is masked in logs.
    console.info("[waitlist:mock] sign-up", { ...row, email: mask(row.email), consent_text: "(stored verbatim)" });
    return { mode: "mock" };
  }

  const url = `${process.env.SUPABASE_URL!.replace(/\/$/, "")}/rest/v1/waitlist?on_conflict=store_id,email`;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Content-Profile": "marketing",
      Prefer: "resolution=ignore-duplicates,return=minimal",
    },
    body: JSON.stringify(row),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Supabase insert failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
  return { mode: "supabase" };
}
