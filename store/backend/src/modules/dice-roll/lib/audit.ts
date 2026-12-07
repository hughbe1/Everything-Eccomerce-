/** Weekly fairness check (roll-a-6 terms §9, legal-ops §2b): rolls, wins, win rate vs 1 in 6, unpaid wins. */
export type AuditRow = { roll: number; won: boolean; status: string; refund_amount: number | null; forced: boolean }

export type AuditSummary = {
  orders: number
  rolls: number
  forced_rolls: number
  wins: number
  win_rate: number | null
  expected_rate: number
  /** How many standard deviations the win count is from n/6 (|z| > 3 deserves a look). */
  z_score: number | null
  faces: Record<string, number>
  refunded: number
  refunded_amount: number
  unpaid_wins: number
}

export function summarise(orders: number, rows: AuditRow[]): AuditSummary {
  const real = rows.filter((r) => !r.forced)
  const n = real.length
  const wins = real.filter((r) => r.won).length
  const p = 1 / 6
  const faces: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0 }
  for (const r of real) faces[String(r.roll)] = (faces[String(r.roll)] ?? 0) + 1
  const refundedRows = rows.filter((r) => r.status === "refunded")
  return {
    orders,
    rolls: rows.length,
    forced_rolls: rows.length - n,
    wins,
    win_rate: n ? wins / n : null,
    expected_rate: p,
    z_score: n ? (wins - n * p) / Math.sqrt(n * p * (1 - p)) : null,
    faces,
    refunded: refundedRows.length,
    refunded_amount: Math.round(refundedRows.reduce((s, r) => s + Number(r.refund_amount ?? 0), 0) * 100) / 100,
    unpaid_wins: rows.filter((r) => r.won && r.status !== "refunded").length,
  }
}
