import type { NextRequest } from "next/server";
import { consentText } from "@/lib/config";
import { syncToKlaviyo } from "@/lib/klaviyo";
import { rateLimited } from "@/lib/rate-limit";
import { mask, saveSignup } from "@/lib/store";
import { cleanSource, cleanUtm, normaliseEmail } from "@/lib/validate";

const MIN_FILL_MS = 1500; // humans take longer than this to type an email and tick a box

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return json({ ok: false, error: "Too many tries. Please wait a few minutes." }, 429);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Something went wrong. Please try again." }, 400);
  }

  // Bot traps: a hidden field people never see, and a form filled faster than a person could.
  // Reply as if it worked so bots learn nothing.
  const startedAt = Number(body.startedAt);
  if (body.website || !Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return json({ ok: true });
  }

  const email = normaliseEmail(body.email);
  if (!email) return json({ ok: false, error: "Please enter a valid email address." }, 400);
  if (body.consent !== true) {
    return json({ ok: false, error: "Please tick the box so we can email you." }, 400);
  }

  const consentedAt = new Date().toISOString();
  try {
    await saveSignup({ email, consentText, consentedAt, source: cleanSource(body.source), utm: cleanUtm(body.utm) });
  } catch (err) {
    console.error("[waitlist] save failed for", mask(email), err);
    return json({ ok: false, error: "We couldn't save that just now. Please try again." }, 502);
  }

  try {
    await syncToKlaviyo(email, consentedAt);
  } catch (err) {
    console.warn("[waitlist] Klaviyo sync error", err);
  }

  return json({ ok: true });
}
