// Parsers for agent A8's research tables (research/inspiration/*.md). They load what is
// well-formed and list everything else as skipped, with a reason. Strategy evidence only
// (D-007, D-029): names, public ratings, ad counts, prices. Never competitors' assets.
import { firstDate, parseRange, parseTables, plain, rowObject, slug, type MdTable } from "./markdown.ts";
import type { Skipped } from "./ledgers.ts";

export type CompetitorRow = {
  competitor_id: string;
  name: string;
  url: string | null;
  segment: string;
  store_id: string;
  review_rating: number | null;
  review_count: number | null;
  review_source: string | null;
  score_reviews: number | null;
  score_marketing: number | null;
  score_store: number | null;
  verdict: string | null;
  checked_at: string;
  source_file: string;
};

export type SignalRow = {
  competitor_id: string;
  signal: string;
  value_num: number | null;
  value_text: string | null;
  source: string;
  checked_at: string;
  confidence: "high" | "medium" | "low";
  is_vendor_reported: boolean;
};

export type BenchmarkRow = {
  metric: string;
  value: number;
  unit: string;
  segment: string;
  subject: string | null;
  market: string | null;
  source_url: string | null;
  source_note: string | null;
  checked_at: string;
  confidence: "high" | "medium" | "low";
  is_vendor_reported: boolean;
  source_file: string;
  natural_key: string;
};

export type UnitEconomicsRow = {
  product: string;
  sku: string;
  store_id: string;
  channel: "web" | "meta" | "tiktok_shop";
  scenario: "low" | "mid" | "high" | "actual";
  valid_from: string;
  price_gbp: number;
  landed_cost_gbp: number | null;
  shipping_gbp: number | null;
  payment_fee_gbp: number | null;
  marketplace_fee_gbp: number | null;
  dice_cost_gbp: number | null;
  contribution_gbp: number;
  source: string;
  source_file: string;
};

/** "researched 2026-12-05" in the file's intro, else the first date anywhere. */
export function docDate(md: string): string | null {
  const m = /researched (20\d{2}-\d{2}-\d{2})/.exec(md);
  return m ? m[1] : firstDate(md);
}

function hasHeaders(t: MdTable, ...names: string[]): boolean {
  const h = t.headers.map((x) => plain(x).toLowerCase());
  return names.every((n) => h.some((x) => x.startsWith(n.toLowerCase())));
}

function num(s: string): number {
  return Number(s.replace(/,/g, ""));
}

function skipOthers(file: string, tables: MdTable[], used: Set<MdTable>, why: string): Skipped[] {
  return tables
    .filter((t) => !used.has(t))
    .map((t) => ({ file, line: t.line, reason: `table under "${t.heading}" (${plain(t.headers.slice(0, 3).join(" | "))} ...): ${why}` }));
}

// ------------------------------------------------------------------ competitors.md
const NOT_BRAND_DOMAINS = /^(reviews\.co\.uk|trustpilot\.com|sephora\.co\.uk|spacenk\.com|lookfantastic\.com|cultbeauty\.co\.uk|beautybay\.com|walmart\.com|theindustry\.beauty|admanage\.ai|8x\.social|ulta\.com)/i;

function brandUrl(cells: string[]): string | null {
  for (const c of cells) {
    for (const m of plain(c).matchAll(/\b((?:[a-z0-9-]+\.)+(?:com|co\.uk|uk))(\/[a-z0-9/-]*)?/gi)) {
      if (!NOT_BRAND_DOMAINS.test(m[1])) return `https://${m[1]}${m[2] ?? ""}`.replace(/\/$/, "");
    }
  }
  return null;
}

export function parseCompetitors(md: string, file = "research/inspiration/competitors.md") {
  const checked = docDate(md) ?? "1970-01-01";
  const tables = parseTables(md);
  const competitors: CompetitorRow[] = [];
  const signals: SignalRow[] = [];
  const skipped: Skipped[] = [];
  const used = new Set<MdTable>();
  const t = tables.find((x) => hasHeaders(x, "#", "brand", "(a) reviews", "(b) marketing", "(c) store"));
  if (!t) {
    skipped.push({ file, line: 0, reason: "scored competitor table (# | Brand | (a) Reviews ...) not found" });
    return { competitors, signals, skipped };
  }
  used.add(t);
  // Columns: # | Brand | (a) evidence | a | (b) evidence | b | (c) evidence | c | Total | Verdict
  for (const r of t.rows) {
    const c = r.cells;
    if (c.length < 10) {
      skipped.push({ file, line: r.line, reason: `expected 10 cells, got ${c.length}` });
      continue;
    }
    const brandCell = plain(c[1]);
    const name = brandCell.replace(/\s*\(.*$/, "").trim();
    if (!name) {
      skipped.push({ file, line: r.line, reason: "empty brand" });
      continue;
    }
    const id = slug(name);
    const reviews = plain(c[2]);
    const rating = /(\d\.\d{1,2})\s*\/\s*~?([\d,]+)/.exec(reviews);
    const score = (s: string) => {
      const m = /^(\d)/.exec(plain(s));
      return m ? Number(m[1]) : null;
    };
    competitors.push({
      competitor_id: id,
      name,
      url: brandUrl([c[6], c[2], c[4]]),
      segment: "uk_silk_sleep",
      store_id: "sleep",
      review_rating: rating ? Number(rating[1]) : null,
      review_count: rating ? num(rating[2]) : null,
      review_source: rating ? reviews.slice(0, 160) : null,
      score_reviews: score(c[3]),
      score_marketing: score(c[5]),
      score_store: score(c[7]),
      verdict: plain(c[9]) || null,
      checked_at: firstDate(c.join(" ")) ?? checked,
      source_file: file,
    });
    const at = firstDate(c.join(" ")) ?? checked;
    const add = (signal: string, value_num: number | null, value_text: string | null, source: string, confidence: SignalRow["confidence"], vendor = false) =>
      signals.push({ competitor_id: id, signal, value_num, value_text, source, checked_at: at, confidence, is_vendor_reported: vendor });
    if (rating) {
      add("review_rating", Number(rating[1]), null, "competitors.md (a) evidence", "medium");
      add("review_count", num(rating[2]), null, "competitors.md (a) evidence", "medium");
    }
    const mk = plain(c[4]);
    const adSource = /admanage/i.test(mk) ? "admanage.ai (third-party Meta Ad Library mirror), unverified" : "competitors.md (b) evidence";
    const pick = (re: RegExp) => {
      const m = re.exec(mk);
      return m ? num(m[1]) : null;
    };
    const signalsFound: [string, number | null][] = [
      ["total_ads", pick(/([\d,]+) Meta ads/)],
      ["active_ads", pick(/([\d,]+) live\b/)],
      ["new_ads_per_week", pick(/~?([\d,]+) new\/week/)],
      ["ad_age_days", pick(/longest run ([\d,]+) days/)],
      ["partnership_ads", pick(/([\d,]+) (?:creator )?partnership ads/)],
      ["uk_reach_pct", pick(/UK ([\d.]+)% of reach/) ?? pick(/UK ([\d.]+)%/)],
    ];
    for (const [s, v] of signalsFound) if (v !== null) add(s, v, null, adSource, "low");
    const store = plain(c[6]);
    const free = /free (?:UK |GB )?(?:delivery|shipping) over £(\d+)/i.exec(store);
    if (free) add("free_delivery_threshold_gbp", Number(free[1]), null, "competitors.md (c) evidence", "medium");
    const ret = /(\d+)[- ]day(?:s)? (?:free )?returns/i.exec(store) ?? /"(\d+) days free returns"/i.exec(store);
    if (ret) add("returns_days", Number(ret[1]), null, "competitors.md (c) evidence", "medium");
    // First shelf price that is not a free-delivery threshold.
    const price = /([^.;,£]{0,30}?(?<!over )£(\d+(?:\.\d+)?)[^.;,£]{0,30})/.exec(store);
    if (price) add("price_gbp", Number(price[2]), price[1].trim(), "competitors.md (c) evidence", "medium");
    const offer = /(buy \d get \d free|up to \d+% off|\d+% off(?: sitewide)?)/i.exec(mk);
    if (offer) add("offer", null, offer[1], adSource, "low");
  }
  skipped.push(...skipOthers(file, tables, used, "qualitative, no target table"));
  return { competitors, signals, skipped };
}

// ------------------------------------------------------------------ tiktok-shop.md
export function parseTikTokShop(md: string, file = "research/inspiration/tiktok-shop.md") {
  const checked = docDate(md) ?? "1970-01-01";
  const tables = parseTables(md);
  const benchmarks: BenchmarkRow[] = [];
  const skipped: Skipped[] = [];
  const used = new Set<MdTable>();

  const evidence = tables.find((x) => hasHeaders(x, "product", "example listing", "price", "sales evidence", "market"));
  if (evidence) {
    used.add(evidence);
    for (const r of evidence.rows) {
      const o = rowObject(evidence.headers, r.cells);
      const product = plain(o["Product"] ?? "");
      const brand = plain(o["Example listing / brand"] ?? "");
      const ev = plain(o[Object.keys(o).find((k) => k.startsWith("Sales evidence")) ?? ""] ?? "");
      const marketRaw = plain(o["Market"] ?? "");
      const market = marketRaw.replace("?", " (unconfirmed)");
      const vendor = /vendor|fastmoss|darkroom|kalodata|findniche/i.test(ev);
      const seg = `${slug(marketRaw.replace("?", "")) || "unknown"}_tiktok_shop_${slug(product)}`;
      const base = { segment: seg, subject: `${product}${brand && brand !== "—" ? ` (${brand})` : ""}`, market, source_url: null,
        source_note: ev.slice(0, 240), checked_at: checked, confidence: "low" as const, is_vendor_reported: vendor, source_file: file };
      let found = 0;
      const push = (metric: string, value: number, unit: string, i: number) => {
        found++;
        benchmarks.push({ ...base, metric, value, unit, natural_key: `${file}|${seg}|${slug(brand)}|${metric}|${i}` });
      };
      let i = 0;
      for (const m of ev.matchAll(/\$([\d.,]+)\s*([KM])?\b[^,;]*?revenue|\$([\d,]+(?:\.\d+)?)\s*([KM])?\s+in one week/g)) {
        const raw = m[1] ?? m[3];
        const suf = m[2] ?? m[4];
        push(m[1] ? "tiktok_shop_revenue" : "tiktok_shop_revenue_week", num(raw) * (suf === "M" ? 1e6 : suf === "K" ? 1e3 : 1), "usd", i++);
      }
      for (const m of ev.matchAll(/~?([\d,.]+)\s*([KM])?\s+(?:TikTok )?searches/g)) push("tiktok_searches_7d", num(m[1]) * (m[2] === "K" ? 1e3 : m[2] === "M" ? 1e6 : 1), "count", i++);
      if (!/revenue|in one week|searches/.test(ev)) {
        // "176.5K, 175.3K and 161.0K sold", "56.6K sold", "~108.2K units", "19,591 and 4,380 sold"
        const soldClause = /([\d.,KM\s~and]+?)\s+(?:sold|units)\b/.exec(ev);
        if (soldClause) {
          for (const m of soldClause[1].matchAll(/~?([\d,]+(?:\.\d+)?)\s*([KM])?/g)) {
            if (!m[1] || m[1] === ",") continue;
            push("tiktok_shop_units_sold", Math.round(num(m[1]) * (m[2] === "K" ? 1e3 : m[2] === "M" ? 1e6 : 1)), "units", i++);
          }
        }
      }
      if (!found) skipped.push({ file, line: r.line, reason: `${product}: no sold count, revenue or search number in "${ev.slice(0, 60)}"` });
    }
  } else {
    skipped.push({ file, line: 0, reason: "TikTok Shop evidence table (Product | Example listing / brand | ...) not found" });
  }

  const rules = tables.find((x) => hasHeaders(x, "rule", "detail", "effect"));
  if (rules) {
    used.add(rules);
    for (const r of rules.rows) {
      const o = rowObject(rules.headers, r.cells);
      const rule = plain(o["Rule"] ?? "");
      const detail = plain(Object.entries(o).find(([k]) => k.startsWith("Detail"))?.[1] ?? "");
      const pct = /^([\d.]+)% /.exec(detail);
      const fee = /^£([\d.]+) per/.exec(detail);
      const metric = `tiktok_shop_${slug(rule)}`;
      if (pct) {
        benchmarks.push({ metric, value: Number(pct[1]) / 100, unit: "ratio", segment: "uk_tiktok_shop", subject: rule, market: "UK",
          source_url: null, source_note: detail.slice(0, 240), checked_at: checked, confidence: "medium", is_vendor_reported: false,
          source_file: file, natural_key: `${file}|uk_tiktok_shop|${metric}` });
      } else if (fee) {
        benchmarks.push({ metric, value: Number(fee[1]), unit: "gbp", segment: "uk_tiktok_shop", subject: rule, market: "UK",
          source_url: null, source_note: detail.slice(0, 240), checked_at: checked, confidence: "low", is_vendor_reported: false,
          source_file: file, natural_key: `${file}|uk_tiktok_shop|${metric}` });
      } else {
        skipped.push({ file, line: r.line, reason: `rule "${rule}": no leading % or £ per-order figure` });
      }
    }
  }
  skipped.push(...skipOthers(file, tables, used, "qualitative, no target table"));
  return { benchmarks, skipped };
}

// ------------------------------------------------------------------ suppliers.md §4 unit economics
export function parseUnitEconomics(md: string, file = "research/inspiration/suppliers.md") {
  const validFrom = docDate(md) ?? "1970-01-01";
  const tables = parseTables(md);
  const rows: UnitEconomicsRow[] = [];
  const skipped: Skipped[] = [];
  const used = new Set<MdTable>();
  const t = tables.find((x) => hasHeaders(x, "product", "price", "fob", "landed", "own store contribution"));
  if (!t) {
    skipped.push({ file, line: 0, reason: "unit economics table (Product | Price | FOB | Landed | Own store contribution ...) not found" });
    return { rows, skipped };
  }
  used.add(t);
  const h = t.headers.map(plain);
  const col = (prefix: string) => h.findIndex((x) => x.toLowerCase().startsWith(prefix.toLowerCase()));
  const iProduct = col("Product"), iPrice = col("Price"), iLanded = col("Landed"), iOwn = col("Own store contribution"),
    iDice = h.findIndex((x) => /after dice/i.test(x)), iTik = col("TikTok Shop contribution");
  for (const r of t.rows) {
    const c = r.cells;
    const product = plain(c[iProduct] ?? "").replace(/\s*\(.*\)\s*$/, "");
    const price = parseRange(c[iPrice] ?? "");
    const landed = parseRange(c[iLanded] ?? "");
    const own = parseRange(c[iOwn] ?? "");
    const after = iDice >= 0 ? parseRange(c[iDice] ?? "") : null;
    const tik = iTik >= 0 ? parseRange(c[iTik] ?? "") : null;
    if (!product || !price || !landed || !own) {
      skipped.push({ file, line: r.line, reason: `${product || "row"}: price, landed cost or contribution did not parse` });
      continue;
    }
    const src = `A8 estimate, ${file} §4 (${validFrom}); supplier prices unverified, $1 = £0.79 assumed`;
    // Low-cost quote -> low landed cost -> HIGH contribution (and vice versa).
    for (const [scenario, li, ci] of [["low", 0, 1], ["high", 1, 0]] as const) {
      const contribWeb = after ? after[ci] : own[ci];
      rows.push({
        product, sku: "", store_id: "sleep", channel: "web", scenario, valid_from: validFrom, price_gbp: price[0],
        landed_cost_gbp: landed[li], shipping_gbp: null, payment_fee_gbp: null, marketplace_fee_gbp: null,
        dice_cost_gbp: after ? Math.round((own[ci] - after[ci]) * 100) / 100 : null,
        contribution_gbp: contribWeb, source: src, source_file: file,
      });
      if (tik) {
        rows.push({
          product, sku: "", store_id: "sleep", channel: "tiktok_shop", scenario, valid_from: validFrom, price_gbp: price[0],
          landed_cost_gbp: landed[li], shipping_gbp: null, payment_fee_gbp: null, marketplace_fee_gbp: null,
          dice_cost_gbp: 0, contribution_gbp: tik[ci], source: src, source_file: file,
        });
      }
    }
  }
  skipped.push(...skipOthers(file, tables, used, "no target table yet (supplier list / product scores; see handover/notes/data.md)"));
  return { rows, skipped };
}
