/**
 * Medusa v2 Admin API client with a hard safety rail:
 *  - reads: any GET under /admin
 *  - writes: ONLY POST /admin/products (create), and the body must say status "draft"
 *  - no DELETE, no updates to existing products, no price changes, no publishing.
 * Auth: a secret API key (Basic auth, Medusa's documented scheme) or an admin login (Bearer JWT).
 */
export type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{
  ok: boolean
  status: number
  json(): Promise<any>
  text(): Promise<string>
}>

export class SafetyError extends Error {}

export type MedusaOptions = { url: string; apiKey?: string; email?: string; password?: string; fetch?: FetchLike }

export class MedusaAdmin {
  private token: string | null = null
  private readonly f: FetchLike
  readonly url: string
  private readonly opts: MedusaOptions
  constructor(opts: MedusaOptions) {
    this.opts = opts
    this.url = opts.url.replace(/\/$/, "")
    this.f = opts.fetch ?? (globalThis.fetch as unknown as FetchLike)
    if (!opts.apiKey && !(opts.email && opts.password))
      throw new Error("Set MEDUSA_ADMIN_API_KEY (secret key, sk_...) or MEDUSA_ADMIN_EMAIL + MEDUSA_ADMIN_PASSWORD in automation/.env")
  }

  static fromEnv(fetchImpl?: FetchLike): MedusaAdmin {
    const url = process.env.MEDUSA_ADMIN_URL
    if (!url) throw new Error("Set MEDUSA_ADMIN_URL in automation/.env (local: http://localhost:9000)")
    return new MedusaAdmin({
      url,
      apiKey: process.env.MEDUSA_ADMIN_API_KEY || undefined,
      email: process.env.MEDUSA_ADMIN_EMAIL || undefined,
      password: process.env.MEDUSA_ADMIN_PASSWORD || undefined,
      fetch: fetchImpl,
    })
  }

  private async authHeader(): Promise<string> {
    if (this.opts.apiKey) return `Basic ${Buffer.from(`${this.opts.apiKey}:`).toString("base64")}`
    if (!this.token) {
      const res = await this.f(`${this.url}/auth/user/emailpass`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: this.opts.email, password: this.opts.password }),
      })
      if (!res.ok) throw new Error(`Medusa login failed (${res.status})`)
      this.token = (await res.json()).token
    }
    return `Bearer ${this.token}`
  }

  /** The only place requests leave this module. Enforces the safety rail. */
  private async request(method: "GET" | "POST", path: string, body?: unknown): Promise<any> {
    const bare = path.split("?")[0]
    if (method !== "GET" && method !== "POST") throw new SafetyError(`Refused: ${method} is never allowed (automation doesn't delete or replace anything)`)
    if (!bare.startsWith("/admin/")) throw new SafetyError(`Refused: ${path} is not an Admin API path`)
    if (method === "POST") {
      if (bare !== "/admin/products") throw new SafetyError(`Refused: automation may only create products (POST /admin/products), not ${method} ${bare}`)
      const status = (body as { status?: string } | undefined)?.status
      if (status !== "draft") throw new SafetyError(`Refused: new products must be created as status "draft" (got ${status})`)
    }
    const res = await this.f(`${this.url}${path}`, {
      method,
      headers: { authorization: await this.authHeader(), "content-type": "application/json", accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`Medusa ${method} ${bare} → ${res.status}: ${(await res.text()).slice(0, 300)}`)
    return res.json()
  }

  get(path: string) {
    return this.request("GET", path)
  }

  createDraftProduct(payload: { status: "draft" } & Record<string, unknown>) {
    return this.request("POST", "/admin/products", payload)
  }

  async salesChannelId(name: string): Promise<string | null> {
    const r = await this.get(`/admin/sales-channels?name=${encodeURIComponent(name)}&fields=id,name`)
    return r.sales_channels?.find((c: { name: string }) => c.name === name)?.id ?? null
  }

  async defaultShippingProfileId(): Promise<string | null> {
    const r = await this.get(`/admin/shipping-profiles?fields=id,type,name`)
    const list = r.shipping_profiles ?? []
    return (list.find((p: { type: string }) => p.type === "default") ?? list[0])?.id ?? null
  }

  async tagId(value: string): Promise<string | null> {
    const r = await this.get(`/admin/product-tags?value=${encodeURIComponent(value)}&fields=id,value`)
    return r.product_tags?.find((t: { value: string }) => t.value === value)?.id ?? null
  }

  /** Variants by SKU, with their product's status and inventory item ids (for kits). */
  async variantsBySku(skus: string[]): Promise<Map<string, { id: string; product_id: string; status: string; inventory_item_id: string | null }>> {
    const out = new Map()
    for (let i = 0; i < skus.length; i += 50) {
      const chunk = skus.slice(i, i + 50)
      const q = chunk.map((s) => `sku[]=${encodeURIComponent(s)}`).join("&")
      const r = await this.get(`/admin/product-variants?${q}&limit=100&fields=id,sku,product_id,product.status,*inventory_items`)
      for (const v of r.variants ?? [])
        out.set(v.sku, {
          id: v.id,
          product_id: v.product_id,
          status: v.product?.status ?? "unknown",
          inventory_item_id: v.inventory_items?.[0]?.inventory_item_id ?? null,
        })
    }
    return out
  }

  async productByHandle(handle: string): Promise<{ id: string; status: string } | null> {
    const r = await this.get(`/admin/products?handle=${encodeURIComponent(handle)}&fields=id,handle,status`)
    return r.products?.[0] ?? null
  }

  /** Published products in a sales channel with their GBP variant prices (lowest variant price). */
  async channelPrices(salesChannelId: string, currency = "gbp"): Promise<Map<string, { title: string; price: number; status: string }>> {
    const out = new Map()
    let offset = 0
    for (;;) {
      const r = await this.get(
        `/admin/products?sales_channel_id[]=${salesChannelId}&limit=100&offset=${offset}&fields=handle,title,status,*variants.prices`,
      )
      for (const p of r.products ?? []) {
        const amounts = (p.variants ?? []).flatMap((v: any) => (v.prices ?? []).filter((x: any) => x.currency_code === currency).map((x: any) => Number(x.amount)))
        if (amounts.length && p.status === "published") out.set(p.handle, { title: p.title, price: Math.min(...amounts), status: p.status })
      }
      offset += 100
      if (offset >= (r.count ?? 0)) break
    }
    return out
  }
}
