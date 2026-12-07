import { MedusaService } from "@medusajs/framework/utils"
import { DiceRoll } from "./models/dice-roll"
import { assertForceRollAllowed } from "./lib/roll"

class DiceRollModuleService extends MedusaService({ DiceRoll }) {
  constructor(...args: any[]) {
    // @ts-ignore MedusaService constructor args are passed through untouched
    super(...args)
    // Fail at boot, not at the first order, if a test-only override leaked into production.
    assertForceRollAllowed()
  }
}

export default DiceRollModuleService
