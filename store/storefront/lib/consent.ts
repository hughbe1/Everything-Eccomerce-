"use client";
// Cookie consent (PECR / UK GDPR). Nothing non-essential runs until the shopper chooses.
// The choice is kept in one first-party cookie, CONSENT_COOKIE, which is strictly necessary to remember it.
// Categories: analytics (dataLayer consumers such as a tag manager) and advertising (Meta Pixel, TikTok Pixel).

import { CONSENT_COOKIE } from "@/lib/consent-names";

export { CONSENT_COOKIE };
export const CONSENT_DAYS = 180;
const VERSION = "1";

export type Consent = { analytics: boolean; advertising: boolean; decided: boolean };

const UNDECIDED: Consent = { analytics: false, advertising: false, decided: false };
let current: Consent | null = null;
const listeners = new Set<() => void>();

function read(): Consent {
  try {
    const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CONSENT_COOKIE}=`))?.split("=")[1];
    if (!raw) return UNDECIDED;
    const [v, a, m] = decodeURIComponent(raw).split(".");
    if (v !== VERSION) return UNDECIDED;
    return { analytics: a === "1", advertising: m === "1", decided: true };
  } catch {
    return UNDECIDED;
  }
}

export function getConsent(): Consent {
  if (typeof document === "undefined") return UNDECIDED;
  return (current ??= read());
}

export function getServerConsent(): Consent | null {
  return null;
}

export function subscribeConsent(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function saveConsent(choice: { analytics: boolean; advertising: boolean }): void {
  current = { ...choice, decided: true };
  const value = `${VERSION}.${choice.analytics ? 1 : 0}.${choice.advertising ? 1 : 0}`;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${CONSENT_DAYS * 86400}; Path=/; SameSite=Lax${secure}`;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "consent_update",
    consent: {
      analytics_storage: choice.analytics ? "granted" : "denied",
      ad_storage: choice.advertising ? "granted" : "denied",
      ad_user_data: choice.advertising ? "granted" : "denied",
      ad_personalization: choice.advertising ? "granted" : "denied",
    },
  });
  listeners.forEach((fn) => fn());
}

// Lets the footer's "Cookie settings" link reopen the banner.
const reopenListeners = new Set<() => void>();
export function onReopenConsent(fn: () => void): () => void {
  reopenListeners.add(fn);
  return () => reopenListeners.delete(fn);
}
export function reopenConsent(): void {
  reopenListeners.forEach((fn) => fn());
}

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}
