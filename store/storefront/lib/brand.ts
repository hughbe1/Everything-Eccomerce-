// Picks the active brand. One codebase, one deploy per brand (T3-HANDOVER/04 §3).
import { sleep } from "@/brands/sleep";
import type { BrandConfig } from "@/lib/brand-types";

const brands: Record<string, BrandConfig> = { sleep };

export const brand: BrandConfig = brands[process.env.NEXT_PUBLIC_STORE_ID ?? "sleep"] ?? sleep;
