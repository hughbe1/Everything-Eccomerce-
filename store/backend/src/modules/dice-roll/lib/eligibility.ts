/**
 * Who gets a roll (content/policies/roll-a-6-terms.md, D-015, D-031). Pure functions, unit-tested.
 *
 * An order is rolled only when ALL of these hold:
 * 1. DICE_PROMO_ENABLED is on (global kill switch, default off).
 * 2. Its sales channel's metadata has `dice_roll.enabled === true`. A missing `dice_roll` key means off,
 *    so marketplace channels (sleep-tiktok-shop) never roll (D-031).
 * 3. It was placed inside the promotion window: the channel's `starts_at`/`ends_at`, falling back to
 *    DICE_PROMO_START / DICE_PROMO_END. Date-only values are whole UK days (start 00:00, end 23:59:59.999
 *    Europe/London). No date = no limit on that side.
 * 4. It is fully paid (captured ≥ total, total > 0) and not cancelled.
 * 5. It ships to the UK (country code "gb", which includes Northern Ireland). Jersey, Guernsey and the
 *    Isle of Man are excluded by the terms (§3).
 */

export type ChannelDiceSettings = { enabled?: unknown; starts_at?: unknown; ends_at?: unknown }

export type OrderFacts = {
  placed_at: Date
  total: number
  captured: number
  status?: string | null
  shipping_country?: string | null
}

export type Eligibility = { eligible: true } | { eligible: false; reason: IneligibleReason }
export type IneligibleReason =
  | "promo_disabled"
  | "channel_off"
  | "before_start"
  | "after_end"
  | "not_paid"
  | "cancelled"
  | "outside_uk"

const ELIGIBLE_COUNTRIES = ["gb"]

function flag(value: string | undefined): boolean {
  return ["1", "true", "yes", "on"].includes((value ?? "").trim().toLowerCase())
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/** Offset of Europe/London from UTC at a given instant, in minutes (0 in winter, 60 in summer). */
function londonOffsetMinutes(at: Date): number {
  const part = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", timeZoneName: "shortOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value
  const m = part?.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/)
  if (!m) return 0
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0))
}

/** Parses a window bound. Date-only strings become the start (or end) of that day in UK time. */
export function parseBound(value: unknown, side: "start" | "end"): Date | null {
  if (value === null || value === undefined || value === "") return null
  if (value instanceof Date) return value
  if (typeof value !== "string") throw new Error(`Invalid dice-roll date: ${JSON.stringify(value)}`)
  const v = value.trim()
  if (DATE_ONLY.test(v)) {
    const utc = new Date(`${v}T${side === "start" ? "00:00:00.000" : "23:59:59.999"}Z`)
    return new Date(utc.getTime() - londonOffsetMinutes(utc) * 60_000)
  }
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid dice-roll date: "${value}"`)
  return d
}

export function promoWindow(channel: ChannelDiceSettings | null | undefined, env: NodeJS.ProcessEnv = process.env) {
  return {
    start: parseBound(channel?.starts_at ?? env.DICE_PROMO_START, "start"),
    end: parseBound(channel?.ends_at ?? env.DICE_PROMO_END, "end"),
  }
}

/** Reads `dice_roll` from a sales channel's metadata. Missing or malformed = off. */
export function channelDiceSettings(metadata: Record<string, unknown> | null | undefined): ChannelDiceSettings | null {
  const raw = metadata?.dice_roll
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  return raw as ChannelDiceSettings
}

/** Promotion switched on for this channel at this moment (ignores the order's own facts). */
export function promoActive(
  channel: ChannelDiceSettings | null,
  at: Date,
  env: NodeJS.ProcessEnv = process.env
): Eligibility {
  if (!flag(env.DICE_PROMO_ENABLED)) return { eligible: false, reason: "promo_disabled" }
  if (!channel || channel.enabled !== true) return { eligible: false, reason: "channel_off" }
  const { start, end } = promoWindow(channel, env)
  if (start && at < start) return { eligible: false, reason: "before_start" }
  if (end && at > end) return { eligible: false, reason: "after_end" }
  return { eligible: true }
}

export function orderEligibility(
  channel: ChannelDiceSettings | null,
  order: OrderFacts,
  env: NodeJS.ProcessEnv = process.env
): Eligibility {
  const active = promoActive(channel, order.placed_at, env)
  if (!active.eligible) return active
  if (order.status === "canceled") return { eligible: false, reason: "cancelled" }
  if (!(order.total > 0) || order.captured + 0.005 < order.total) return { eligible: false, reason: "not_paid" }
  if (!ELIGIBLE_COUNTRIES.includes((order.shipping_country ?? "").toLowerCase())) {
    return { eligible: false, reason: "outside_uk" }
  }
  return { eligible: true }
}
