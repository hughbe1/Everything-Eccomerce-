import { ExecArgs } from "@medusajs/framework/types"
import { seedStore } from "../lib/seed-store"

export default async function seed({ container }: ExecArgs) {
  await seedStore(container)
}
