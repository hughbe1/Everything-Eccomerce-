import { randomInt } from "node:crypto"

export type DieFace = 1 | 2 | 3 | 4 | 5 | 6
export const WINNING_FACE: DieFace = 6

/**
 * DICE_FORCE_ROLL is a test-only override (e.g. "6" to test the refund path).
 * It must never work in production: this throws if it is set there.
 */
export function assertForceRollAllowed(env: NodeJS.ProcessEnv = process.env) {
  const forced = env.DICE_FORCE_ROLL
  if (forced === undefined || forced === "") return
  if (env.NODE_ENV === "production") {
    throw new Error("DICE_FORCE_ROLL is set while NODE_ENV=production. Forced rolls are for tests only; remove it.")
  }
  if (!/^[1-6]$/.test(forced.trim())) {
    throw new Error(`DICE_FORCE_ROLL must be a whole number from 1 to 6, got "${forced}"`)
  }
}

/** One fair roll of a six-sided die from the OS's secure random source (1 in 6 for each face). */
export function rollDie(env: NodeJS.ProcessEnv = process.env): { roll: DieFace; forced: boolean } {
  assertForceRollAllowed(env)
  const forced = env.DICE_FORCE_ROLL?.trim()
  if (forced) return { roll: Number(forced) as DieFace, forced: true }
  return { roll: randomInt(1, 7) as DieFace, forced: false }
}
