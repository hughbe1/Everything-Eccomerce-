"use client";
// Meta Pixel and TikTok Pixel, loaded ONLY after the shopper accepts advertising cookies, and only when their ids
// are configured (NEXT_PUBLIC_META_PIXEL_ID / NEXT_PUBLIC_TIKTOK_PIXEL_ID). They never read the page themselves:
// this bridge forwards our own dataLayer events (lib/analytics.ts) with the same event_id, so A10's server-side
// Conversions API can send matching events and the platforms de-duplicate them (purchase: event_id = order id).
// Also captures UTM / click ids from the landing URL into memory (lib/attribution.ts; no storage).
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { captureAttribution } from "@/lib/attribution";
import { getConsent, subscribeConsent } from "@/lib/consent";
import { TRACK_EVENT, type Item, type TrackEvent } from "@/lib/analytics";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
type Ttq = { load: (id: string) => void; page: () => void; track: (e: string, p?: object, o?: object) => void } & Record<string, unknown>;
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    ttq?: Ttq;
    TiktokAnalyticsObject?: string;
  }
}

const META_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const TIKTOK_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID;

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function loadMeta(id: string) {
  if (window.fbq) return;
  const fbq: Fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue!.push(args);
  };
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = window._fbq = fbq;
  addScript("https://connect.facebook.net/en_US/fbevents.js");
  fbq("init", id);
  fbq("track", "PageView");
}

function loadTikTok(id: string) {
  if (window.ttq) return;
  // Minimal queue stub, equivalent to TikTok's snippet: calls are queued until the SDK loads.
  const queue: unknown[][] = [];
  const ttq = { _q: queue } as unknown as Ttq;
  for (const m of ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"]) {
    (ttq as Record<string, unknown>)[m] = (...args: unknown[]) => queue.push([m, ...args]);
  }
  ttq.load = (pixel: string) => {
    (ttq as Record<string, unknown>)._i = { [pixel]: [] };
    addScript(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(pixel)}&lib=ttq`);
  };
  window.TiktokAnalyticsObject = "ttq";
  window.ttq = ttq;
  ttq.load(id);
  ttq.page();
}

const META_EVENT: Record<string, string> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  purchase: "Purchase",
};
const TIKTOK_EVENT: Record<string, string> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  purchase: "CompletePayment",
};

function forward(e: TrackEvent & { event_id: string }) {
  if (e.event === "dice_roll") return;
  const contents = e.items.map((i: Item) => ({ id: i.item_id, quantity: i.quantity, item_price: i.price }));
  const params = { value: e.value, currency: "GBP", content_type: "product", content_ids: e.items.map((i) => i.item_id), contents };
  if (META_ID && window.fbq) window.fbq("track", META_EVENT[e.event], params, { eventID: e.event_id });
  if (TIKTOK_ID && window.ttq) {
    window.ttq.track(
      TIKTOK_EVENT[e.event],
      { value: e.value, currency: "GBP", contents: e.items.map((i) => ({ content_id: i.item_id, quantity: i.quantity, price: i.price })) },
      { event_id: e.event_id },
    );
  }
}

const serverSnapshot = () => false;

export function Pixels() {
  const pathname = usePathname();
  const allowed = useSyncExternalStore(subscribeConsent, () => getConsent().advertising, serverSnapshot);

  useEffect(() => {
    captureAttribution(window.location.search);
  }, [pathname]);

  useEffect(() => {
    if (!allowed || (!META_ID && !TIKTOK_ID)) return;
    if (META_ID) loadMeta(META_ID);
    if (TIKTOK_ID) loadTikTok(TIKTOK_ID);
    const onTrack = (ev: Event) => forward((ev as CustomEvent).detail);
    window.addEventListener(TRACK_EVENT, onTrack);
    return () => window.removeEventListener(TRACK_EVENT, onTrack);
  }, [allowed]);

  return null;
}
