/**
 * Compliance linter for every content item (hooks, scripts, captions, on-screen text, video prompts).
 * Sources: knowledge/10-legal-ops §2 (ASA/CAP, DMCC Act 2024, CTSI pricing guidance), §2b (dice promotion),
 * §2c (no health/sleep/skin/hair outcome claims), knowledge/05-creative-content §4 + higgsfield-video-ads.md §5/§8, L-002, L-004, D-031.
 * "block" = can't be approved. "warn" = owner checks by eye.
 */
import { allowedAmounts, type PriceBook } from "../lib/pricebook.ts"

export type Severity = "block" | "warn"
export type Finding = { rule: string; severity: Severity; field: string; message: string; excerpt: string }
export type Channel = "tiktok" | "reels" | "tiktok-shop"
export type Presenter = "owner" | "ai-presenter" | "hands" | "creator-gifted"

export type LintInput = {
  channel: Channel
  presenter: Presenter
  ai_disclosed: boolean
  product: string | null
  /** £ figures from research that may appear, each with its source, e.g. "£89–£149: optimization/ROUNDS.md S5" */
  sourced_figures: string[]
  /** data behind a superlative ("most chosen"): an order-data export or report path */
  claim_evidence: string | null
  fields: Record<string, string>
  /** field names that are prompts for a video model (stricter: no prices or offers at all) */
  prompt_fields?: string[]
}

type Rule = { id: string; severity: Severity; re: RegExp; message: string; when?: (i: LintInput) => boolean }

const HEALTH: Rule[] = [
  {
    id: "health-sleep-claim",
    severity: "block",
    re: /\b(sleep (better|deeper|longer|faster|soundly|through the night)|better sleep|deeper sleep|improv\w* (your |my )?sleep|fall(ing)? asleep|stay(ing)? asleep|fix(es|ing)? (my|your|their) sleep|insomnia|snor(e|es|ing)|apn(o)?ea|melatonin|restorative sleep|sleep cooler|cooler sleep|wake (up )?(refreshed|rested|better)|sleep quality)\b/i,
    message: "Sleep-outcome claim. Describe the product (material, spec, use), not the outcome (knowledge/10 §2c)",
  },
  {
    id: "health-skin-hair-claim",
    severity: "block",
    re: /\b(skin|wrinkles?|acne|anti-?ag(e|eing|ing)|ageing|aging|collagen|hydrat\w*|frizz(-free)?|breakage|split ends|hair (loss|growth|health|damage)|healthier hair|dermatolog\w*|hypoallergenic)\b/i,
    message: "Skin or hair outcome claim (A3 shows the demo without promising an outcome; knowledge/10 §2c)",
  },
  {
    id: "health-medical-claim",
    severity: "block",
    re: /\b(cures?|heals?|(prevents?|relieves?|reduces?|eases?) (stress|anxiety|pain|tension|headaches?|insomnia|wrinkles|acne|breakage|hair loss)|anxiety|stress relief|calms? (your|the) (mind|nerves)|detox\w*|boosts? (your )?(energy|immunity|immune|mood|recovery|metabolism|collagen)|recovery|longevity|anti-inflammatory|clinically (proven|tested)|therapeutic|treat(s|ment|ing)? (for |of )?(insomnia|acne|anxiety|stress|pain|hair loss|conditions?))\b/i,
    message: "Health or medical claim (CAP Code s.12; knowledge/10 §2c)",
  },
]

const PRICING: Rule[] = [
  {
    id: "was-price",
    severity: "block",
    re: /(\bwas\s+£|\bRRP\b|~~[^~]*£[^~]*~~|<\/?(s|del|strike)>|̶|\bnow only\b|\bcompare at\b|\bslashed\b|\breduced from\b)/i,
    message: "'Was'/strike-through/RRP price: we never show reference prices we didn't charge (CTSI pricing guidance, DMCC)",
  },
  {
    id: "countdown",
    severity: "block",
    re: /\b(ends (tonight|today|soon|at midnight|in \d+)|only \d+ (hours?|hrs?|days?|mins?|minutes?) (left|to go)|last chance|countdown|timer|today only|hurry|don'?t miss out|before it'?s gone|clock is ticking)\b/i,
    message: "Countdown / urgency pressure (DMCC; L-004)",
  },
  {
    id: "scarcity",
    severity: "block",
    re: /\b(only \d+ left|\d+ left in stock|selling (out )?fast|almost (gone|sold out)|low stock|limited stock|few left|going fast|while stocks? lasts?|limited (edition|quantity|run|time))\b/i,
    message: "Stock-scarcity claim (DMCC pressure selling; L-004)",
  },
]

const SUPERLATIVE: Rule = {
  id: "superlative-without-data",
  severity: "block",
  re: /(#\s?1\b|\bnumber one\b|\bno\.?\s?1\b|\bbest[- ]?sell(ing|er|ers)\b|\bmost (chosen|popular|loved|bought|wanted)\b|\btop[- ]rated\b|\baward[- ]winning\b|\bthe best\b|\beveryone'?s (buying|obsessed)\b|\bsold out (\d+|again|twice)\b|\bthousands of (happy )?customers\b)/i,
  message: '"#1", "best-selling", "most chosen" etc. need real data on file (set claim_evidence) (ASA; TikTok bans absolutes)',
}

const AI_AS_CUSTOMER: Rule = {
  id: "ai-presenter-as-customer",
  severity: "block",
  re: /\b(I (bought|ordered|tried|swapped|switched|use|used|love|wear)|I'?ve (been using|bought|tried|switched|swapped)|I have been using|changed my (life|sleep|hair|mornings?|routine)|my (hair|skin|sleep|mornings?) (is|are|has|have|feels?|looks?)|I'?m obsessed|since I (started|switched)|game[- ]changer for me|my (new )?favou?rite)\b/i,
  message: "An AI presenter speaks as a customer: that's a fake testimonial (DMCC Act; L-002). AI presenters explain, they never claim to have used it",
}

const DICE_RE = /\b(roll a (6|six)|dice|order'?s free|free order|1 in 6|one in six|chance (it'?s|your order'?s|of being) free)\b/i
const ODDS_RE = /\b(1 in 6|one in six)\b/i
const POUNDS_RE = /£\s?(\d{1,4}(?:[.,]\d{2})?)/g
const REF_PRICE_RE = /\b(worth|valued? at|value of|usually|normally|regularly|retails? (at|for)|elsewhere|in shops)\s+(over\s+|up to\s+|around\s+)?£\s?(\d{1,4}(?:\.\d{2})?)/gi
const SAVE_RE = /\b(save|saving|you save)\s+(up to\s+)?£\s?(\d{1,4}(?:\.\d{2})?)/gi
const PCT_OFF_RE = /\b\d{1,2}\s?%\s?(off|discount|cheaper|saving)\b/i
const THRESHOLD_RE = /free (uk )?(delivery|shipping|postage)[^.£\n]{0,25}£\s?(\d{1,4}(?:\.\d{2})?)/gi
const PLACEHOLDER_RE = /\{\{[A-Z0-9_]+\}\}|\[(?:cut-off|date|price|name|number|x|insert|tbc)[^\]]*\]/i
const PROMPT_FORBIDDEN = /(£|\$|\bprice\b|\bpriced\b|%\s?off|\bfree (uk )?delivery\b|\boffer\b|\bdiscount\b|\bsale\b|\bdice\b|\bcoupon\b|\bcode\b)/i

const num = (s: string) => Number(s.replace(",", "."))
const excerptOf = (text: string, idx: number, len: number) =>
  text.slice(Math.max(0, idx - 25), Math.min(text.length, idx + len + 25)).replace(/\s+/g, " ").trim()

export function lintItem(input: LintInput, book: PriceBook): Finding[] {
  const out: Finding[] = []
  const add = (rule: string, severity: Severity, field: string, message: string, text: string, idx = 0, len = 0) =>
    out.push({ rule, severity, field, message, excerpt: excerptOf(text, idx, len) })
  const allowed = allowedAmounts(book)
  const refs = [...book.bundle_refs.values()]
  const sourcedNums = new Set(input.sourced_figures.flatMap((s) => [...s.matchAll(POUNDS_RE)].map((m) => num(m[1]))))
  const promptFields = new Set(input.prompt_fields ?? [])
  const all = Object.values(input.fields).join("\n")

  if (input.presenter === "ai-presenter" && !input.ai_disclosed)
    out.push({ rule: "ai-disclosure", severity: "block", field: "meta", message: "AI presenter without the platform AI label / on-screen note (TikTok AIGC, Meta AI info; L-002)", excerpt: "" })
  if (input.presenter === "creator-gifted" && !/#ad\b|#gifted\b/i.test(all))
    out.push({ rule: "gifted-without-ad-label", severity: "block", field: "caption", message: "Gifted/paid creator content needs #ad (CAP Code; knowledge/10 §2)", excerpt: "" })
  if (input.product && !book.products.has(input.product))
    out.push({ rule: "product-not-live", severity: "block", field: "meta", message: `"${input.product}" has no live price in ${book.source === "medusa-live" ? "Medusa" : "the catalogue"}: content must point to a page where the price and offer already exist`, excerpt: "" })

  for (const [field, text] of Object.entries(input.fields)) {
    if (!text) continue
    if (promptFields.has(field)) {
      const m = PROMPT_FORBIDDEN.exec(text)
      if (m) add("price-in-video-prompt", "block", field, "Prices, offers and CTAs go in the editor, never in the video-model prompt (higgsfield-video-ads.md §5)", text, m.index, m[0].length)
    }
    for (const r of [...HEALTH, ...PRICING]) {
      const m = r.re.exec(text)
      if (m) add(r.id, r.severity, field, r.message, text, m.index, m[0].length)
    }
    const sup = SUPERLATIVE.re.exec(text)
    if (sup) {
      if (input.claim_evidence) add(SUPERLATIVE.id, "warn", field, `Superlative backed by ${input.claim_evidence}: re-check the data is current`, text, sup.index, sup[0].length)
      else add(SUPERLATIVE.id, "block", field, SUPERLATIVE.message, text, sup.index, sup[0].length)
    }
    if (input.presenter === "ai-presenter") {
      const m = AI_AS_CUSTOMER.re.exec(text)
      if (m) add(AI_AS_CUSTOMER.id, "block", field, AI_AS_CUSTOMER.message, text, m.index, m[0].length)
    }
    const ph = PLACEHOLDER_RE.exec(text)
    if (ph)
      promptFields.has(field)
        ? add("unfilled-placeholder", "warn", field, "Fill in from the real product photo before generating the video (D-030: video is parked)", text, ph.index, ph[0].length)
        : add("unfilled-placeholder", "block", field, "Fill in the placeholder with a real, checked value before approval", text, ph.index, ph[0].length)

    // Dice promotion (§2b, D-015, D-031)
    const dice = DICE_RE.exec(text)
    if (dice) {
      if (input.channel === "tiktok-shop") add("dice-on-marketplace", "block", field, "The dice roll runs on our own store only, never on TikTok Shop (D-031)", text, dice.index, dice[0].length)
      else if (!book.dice_live)
        add("dice-not-scheduled", "block", field, "The promotion has no start/end dates yet, so it can't be advertised (terms must state them, CAP 8.17; knowledge/10 §2b)", text, dice.index, dice[0].length)
      if (!ODDS_RE.test(text)) add("dice-without-odds", "block", field, 'Always state the odds: "1 in 6 chance" (knowledge/10 §2b)', text, dice.index, dice[0].length)
    }
    if (/\bfree silk\b/i.test(text)) add("dice-free-silk", "block", field, 'Never "free silk": say "1 in 6 chance your order\'s free"', text, 0, 0)

    // Reference prices: "worth £X", "usually £X", "save £X" — only our own real bundle maths
    for (const m of text.matchAll(REF_PRICE_RE)) {
      const x = num(m[4])
      if (!refs.some((r) => r.singles_total === x))
        add("invented-reference-price", "block", field, `"${m[0]}" is a reference/value price we never charged. Only a bundle's real single-price total may be quoted (CTSI pricing guidance, DMCC)`, text, m.index ?? 0, m[0].length)
    }
    for (const m of text.matchAll(SAVE_RE)) {
      const x = num(m[3])
      if (!refs.some((r) => r.saving === x))
        add("invented-saving", "block", field, `"${m[0]}" doesn't match a bundle saving against our own live single prices`, text, m.index ?? 0, m[0].length)
    }
    const pct = PCT_OFF_RE.exec(text)
    if (pct) add("percent-off", "block", field, "'% off' implies a reference price; we don't run reductions (CTSI pricing guidance)", text, pct.index, pct[0].length)

    // Prices must match what's on sale
    if (!promptFields.has(field)) {
      for (const m of text.matchAll(THRESHOLD_RE)) {
        const x = num(m[3])
        if (book.free_delivery_threshold != null && x !== book.free_delivery_threshold)
          add("delivery-threshold-mismatch", "block", field, `Free delivery is from £${book.free_delivery_threshold}, not £${x}`, text, m.index ?? 0, m[0].length)
      }
      for (const m of text.matchAll(POUNDS_RE)) {
        const x = num(m[1])
        const ok = allowed.has(x) || refs.some((r) => r.singles_total === x || r.saving === x) || sourcedNums.has(x)
        if (!ok) add("price-mismatch", "block", field, `£${m[1]} isn't a live price, delivery fee, threshold or offer (${book.source}), and isn't a sourced figure`, text, m.index ?? 0, m[0].length)
        else if (sourcedNums.has(x) && !allowed.has(x)) add("sourced-figure", "warn", field, `£${m[1]} is a research figure: re-check the source before posting`, text, m.index ?? 0, m[0].length)
      }
    }
  }
  // de-duplicate (same rule + field + excerpt)
  const seen = new Set<string>()
  return out.filter((f) => {
    const k = `${f.rule}|${f.field}|${f.excerpt}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export const blocking = (fs: Finding[]) => fs.filter((f) => f.severity === "block")
