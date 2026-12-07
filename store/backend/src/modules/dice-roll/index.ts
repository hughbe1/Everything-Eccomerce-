import { Module } from "@medusajs/framework/utils"
import DiceRollModuleService from "./service"

export const DICE_ROLL_MODULE = "diceRoll"

export default Module(DICE_ROLL_MODULE, {
  service: DiceRollModuleService,
})
