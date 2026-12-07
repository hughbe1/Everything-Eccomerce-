/**
 * Optional LLM step. Provider, key and model id come from env (automation/.env.example); none are in code.
 * With no key, the template output is used unchanged, so everything runs offline.
 * Whatever the model returns is linted again; a blocked rewrite is thrown away.
 */
import type { FetchLike } from "../lib/medusa.ts"
import type { ItemFields } from "./templates.ts"

export type LlmConfig = { provider: "anthropic" | "openai-compatible"; apiKey: string; model: string; baseUrl?: string }

export function llmFromEnv(): LlmConfig | null {
  const provider = process.env.LLM_PROVIDER?.trim()
  const apiKey = process.env.LLM_API_KEY?.trim()
  const model = process.env.LLM_MODEL?.trim()
  if (!provider || !apiKey || !model) return null
  if (provider !== "anthropic" && provider !== "openai-compatible") throw new Error(`LLM_PROVIDER must be "anthropic" or "openai-compatible", got "${provider}"`)
  return { provider, apiKey, model, baseUrl: process.env.LLM_BASE_URL?.trim() || undefined }
}

export const SYSTEM_RULES = `You write short-form video copy for a UK wellness ecommerce brand. Hard rules (UK ASA/CAP Code, DMCC Act 2024):
- Describe the product (material, spec, use). Never claim or imply a health, sleep, skin or hair outcome (no "sleep better", "less frizz", "anti-ageing", "calming").
- No "was" prices, RRP, "worth £X", "% off", countdowns, urgency or stock scarcity.
- No "#1", "best-selling", "most chosen", "the best" or similar.
- An AI presenter explains; it never says it bought, used, tried or loves the product, and never speaks as a customer.
- Only use prices that appear in the draft. Don't add new numbers.
- Keep the hook under 12 words. British English. Plain, warm, specific.
Reply with JSON only: {"hook": "...", "script": "...", "caption": "..."}. Keep the script's beat structure and timings.`

export async function callLlm(cfg: LlmConfig, system: string, user: string, fetchImpl: FetchLike = globalThis.fetch as unknown as FetchLike): Promise<string> {
  if (cfg.provider === "anthropic") {
    const res = await fetchImpl(`${cfg.baseUrl ?? "https://api.anthropic.com"}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": cfg.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: cfg.model, max_tokens: 1200, system, messages: [{ role: "user", content: user }] }),
    })
    if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 200)}`)
    const j = await res.json()
    return (j.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("")
  }
  const res = await fetchImpl(`${cfg.baseUrl ?? "https://api.openai.com"}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({ model: cfg.model, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  })
  if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const j = await res.json()
  return j.choices?.[0]?.message?.content ?? ""
}

/** Asks the model to tighten hook/script/caption. Returns null if the reply isn't usable JSON. */
export async function refineFields(cfg: LlmConfig, draft: ItemFields, brief: string, fetchImpl?: FetchLike): Promise<Partial<ItemFields> | null> {
  const user = `Weekly brief (context):\n${brief.slice(0, 4000)}\n\nDraft to improve:\n${JSON.stringify({ hook: draft.hook, script: draft.script, caption: draft.caption }, null, 2)}`
  const text = await callLlm(cfg, SYSTEM_RULES, user, fetchImpl)
  const m = /\{[\s\S]*\}/.exec(text)
  if (!m) return null
  try {
    const j = JSON.parse(m[0])
    const out: Partial<ItemFields> = {}
    for (const k of ["hook", "script", "caption"] as const) if (typeof j[k] === "string" && j[k].trim()) out[k] = j[k].trim()
    return Object.keys(out).length ? out : null
  } catch {
    return null
  }
}
