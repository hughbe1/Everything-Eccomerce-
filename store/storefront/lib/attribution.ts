"use client";
// Captures UTM / click-id parameters from the landing URL (D-028) and keeps them in memory for this visit.
// No cookie or storage is written, so this needs no consent. They reach Medusa only as cart metadata when
// the shopper adds to bag, and Medusa copies cart metadata onto the order (A5 reads `channel` / `utm_source`).
import type { Attribution } from "@/lib/cart-types";

const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "ttclid"] as const;
let captured: Attribution | undefined;

export function captureAttribution(search: string): void {
  const params = new URLSearchParams(search);
  const found: Attribution = {};
  for (const k of KEYS) {
    const v = params.get(k);
    if (v) found[k] = v.slice(0, 200);
  }
  // Last non-empty click wins within a visit.
  if (Object.keys(found).length) captured = found;
}

export function getAttribution(): Attribution | undefined {
  return captured;
}
