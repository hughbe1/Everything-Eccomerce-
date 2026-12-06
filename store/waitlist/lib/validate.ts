export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type UtmKey = (typeof UTM_KEYS)[number];
export type Utm = Partial<Record<UtmKey, string>>;

export const SOURCES = ["hero", "footer"] as const;
export type Source = (typeof SOURCES)[number];

// Pragmatic check; the real proof is the confirmation email.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normaliseEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return null;
  return email;
}

/** UTM values are campaign labels, not personal data. Keep them short and plain. */
export function cleanUtm(raw: unknown): Utm {
  const out: Utm = {};
  if (!raw || typeof raw !== "object") return out;
  for (const key of UTM_KEYS) {
    const v = (raw as Record<string, unknown>)[key];
    if (typeof v !== "string") continue;
    const clean = v.trim().toLowerCase().replace(/[^a-z0-9._\-+ ]/g, "").slice(0, 100);
    if (clean) out[key] = clean;
  }
  return out;
}

export function cleanSource(raw: unknown): Source {
  return SOURCES.includes(raw as Source) ? (raw as Source) : "hero";
}
