import { assertForceRollAllowed, rollDie } from "../lib/roll"
import { channelDiceSettings, orderEligibility, parseBound, promoActive } from "../lib/eligibility"
import { planRefund, toPence } from "../lib/refund-plan"
import { summarise } from "../lib/audit"

const on = { DICE_PROMO_ENABLED: "true" } as NodeJS.ProcessEnv
const channel = { enabled: true, starts_at: null, ends_at: null }
const paidOrder = {
  placed_at: new Date("2027-01-10T12:00:00Z"),
  total: 62.95,
  captured: 62.95,
  status: "pending",
  shipping_country: "gb",
}

describe("rollDie", () => {
  it("only ever returns 1 to 6, each face roughly 1 in 6", () => {
    const counts = [0, 0, 0, 0, 0, 0]
    const n = 60000
    for (let i = 0; i < n; i++) {
      const { roll, forced } = rollDie({} as NodeJS.ProcessEnv)
      expect(forced).toBe(false)
      counts[roll - 1]++
    }
    for (const c of counts) expect(Math.abs(c - n / 6)).toBeLessThan(500) // > 5 standard deviations
  })

  it("DICE_FORCE_ROLL forces the face outside production", () => {
    expect(rollDie({ DICE_FORCE_ROLL: "6", NODE_ENV: "test" } as any)).toEqual({ roll: 6, forced: true })
  })

  it("DICE_FORCE_ROLL throws in production", () => {
    const env = { DICE_FORCE_ROLL: "6", NODE_ENV: "production" } as any
    expect(() => rollDie(env)).toThrow(/production/)
    expect(() => assertForceRollAllowed(env)).toThrow(/production/)
  })

  it("rejects a forced value that isn't 1 to 6", () => {
    expect(() => assertForceRollAllowed({ DICE_FORCE_ROLL: "7" } as any)).toThrow(/1 to 6/)
    expect(() => assertForceRollAllowed({ NODE_ENV: "production" } as any)).not.toThrow()
  })
})

describe("eligibility", () => {
  it("rolls a paid UK order when the promo and channel are on", () => {
    expect(orderEligibility(channel, paidOrder, on)).toEqual({ eligible: true })
  })

  it("global kill switch off (default) = no roll", () => {
    expect(orderEligibility(channel, paidOrder, {} as any)).toEqual({ eligible: false, reason: "promo_disabled" })
    expect(orderEligibility(channel, paidOrder, { DICE_PROMO_ENABLED: "false" } as any).eligible).toBe(false)
  })

  it("a channel without dice_roll (marketplace, D-031) or with enabled false = no roll", () => {
    expect(channelDiceSettings({ store: "sleep", source: "tiktok_shop" })).toBeNull()
    expect(orderEligibility(null, paidOrder, on)).toEqual({ eligible: false, reason: "channel_off" })
    expect(orderEligibility({ ...channel, enabled: false }, paidOrder, on).eligible).toBe(false)
    expect(orderEligibility({ ...channel, enabled: "true" }, paidOrder, on).eligible).toBe(false)
  })

  it("respects channel dates, falling back to env dates", () => {
    const c = { enabled: true, starts_at: "2027-01-11", ends_at: "2027-01-31" }
    expect(orderEligibility(c, paidOrder, on)).toEqual({ eligible: false, reason: "before_start" })
    const env = { ...on, DICE_PROMO_START: "2027-01-01", DICE_PROMO_END: "2027-01-09" } as any
    expect(orderEligibility(channel, paidOrder, env)).toEqual({ eligible: false, reason: "after_end" })
    // channel dates win over env dates
    expect(orderEligibility({ ...channel, ends_at: "2027-02-01" }, paidOrder, env).eligible).toBe(true)
  })

  it("date-only bounds are whole UK days, including British Summer Time", () => {
    expect(parseBound("2027-01-05", "start")!.toISOString()).toBe("2027-01-05T00:00:00.000Z")
    expect(parseBound("2027-01-05", "end")!.toISOString()).toBe("2027-01-05T23:59:59.999Z")
    expect(parseBound("2027-07-01", "start")!.toISOString()).toBe("2027-06-30T23:00:00.000Z")
    expect(parseBound(null, "start")).toBeNull()
    expect(() => parseBound("soon", "start")).toThrow()
  })

  it("not paid, cancelled or non-UK delivery = no roll", () => {
    expect(orderEligibility(channel, { ...paidOrder, captured: 0 }, on).eligible).toBe(false)
    expect(orderEligibility(channel, { ...paidOrder, total: 0, captured: 0 }, on).eligible).toBe(false)
    expect(orderEligibility(channel, { ...paidOrder, status: "canceled" }, on)).toEqual({ eligible: false, reason: "cancelled" })
    for (const c of ["je", "gg", "im", "fr", null]) {
      expect(orderEligibility(channel, { ...paidOrder, shipping_country: c }, on)).toEqual({
        eligible: false,
        reason: "outside_uk",
      })
    }
  })

  it("promoActive ignores the order", () => {
    expect(promoActive(channel, new Date(), on)).toEqual({ eligible: true })
  })
})

describe("refund plan", () => {
  it("refunds the item total from one payment", () => {
    expect(planRefund(59, [{ id: "pay_1", captured: 62.95, refunded: 0 }])).toEqual([{ payment_id: "pay_1", amount: 59 }])
  })
  it("never refunds more than a payment still holds", () => {
    expect(
      planRefund(59, [
        { id: "pay_1", captured: 30, refunded: 10 },
        { id: "pay_2", captured: 50, refunded: 0 },
      ])
    ).toEqual([
      { payment_id: "pay_1", amount: 20 },
      { payment_id: "pay_2", amount: 39 },
    ])
    expect(planRefund(59, [{ id: "pay_1", captured: 59, refunded: 59 }])).toEqual([])
  })
  it("converts to pence", () => {
    expect(toPence(88.1)).toBe(8810)
    expect(toPence(null)).toBeNull()
  })
})

describe("audit", () => {
  it("counts wins, unpaid wins and leaves forced test rolls out of the rate", () => {
    const s = summarise(10, [
      { roll: 6, won: true, status: "refunded", refund_amount: 59, forced: false },
      { roll: 6, won: true, status: "refund_pending", refund_amount: 24, forced: false },
      { roll: 3, won: false, status: "no_win", refund_amount: null, forced: false },
      { roll: 6, won: true, status: "refunded", refund_amount: 59, forced: true },
    ])
    expect(s).toMatchObject({ orders: 10, rolls: 4, forced_rolls: 1, wins: 2, unpaid_wins: 1, refunded: 2, refunded_amount: 118 })
    expect(s.win_rate).toBeCloseTo(2 / 3)
    expect(s.faces).toEqual({ "1": 0, "2": 0, "3": 1, "4": 0, "5": 0, "6": 2 })
  })
})
