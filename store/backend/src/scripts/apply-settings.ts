import { ExecArgs } from "@medusajs/framework/types"
import { applySettings } from "../lib/apply-settings"

export default async function run({ container }: ExecArgs) {
  await applySettings(container)
}
