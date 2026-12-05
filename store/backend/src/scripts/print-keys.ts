import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/** Prints publishable API keys and their sales channels (for storefront .env files). */
export default async function printKeys({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "api_key",
    fields: ["title", "token", "sales_channels.name"],
    filters: { type: "publishable" },
  })
  for (const key of data as any[]) {
    console.log(`${key.title}: ${key.token}  channels: ${(key.sales_channels ?? []).map((c: any) => c.name).join(", ")}`)
  }
}
