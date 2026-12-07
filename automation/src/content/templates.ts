/**
 * Offline (no-LLM) generator: hook → script, on-screen text, caption and a Higgsfield prompt,
 * per channel. Prompt structure: knowledge/05-creative-content/higgsfield-video-ads.md §4 (Seedance template).
 * Video generation itself stays parked (D-030): this only writes prompts.
 */
import type { StoreConfig } from "../lib/config.ts"
import type { PriceBook } from "../lib/pricebook.ts"
import type { Channel, Presenter } from "./lint.ts"
import type { Angle, Hook } from "./sources.ts"

export type ProductFacts = { handle: string; title: string; price: number; material: string; colour: string; facts: string[] }

export type ItemFields = { hook: string; script: string; on_screen: string; caption: string; higgsfield_prompt: string }

export type ContentItem = {
  id: string
  week: string
  store: string
  channel: Channel
  angle: string
  angle_name: string
  hook_id: string
  product: string | null
  presenter: Presenter
  ai_disclosed: boolean
  sourced_figures: string[]
  claim_evidence: string | null
  status: "draft" | "approved" | "posted"
  generated_by: "template" | "llm"
  lint: "pass" | "warn" | "blocked"
  created: string
  approved_at?: string
  posted_at?: string
  posted_url?: string
  fields: ItemFields
}

export const CHANNEL_LABEL: Record<Channel, string> = { tiktok: "TikTok (organic)", reels: "Instagram Reels", "tiktok-shop": "TikTok Shop video" }

const FIRST_PERSON = /^(I|I'm|I've|I'd|My|We|We're|We've)\b|\b(I|we) (weighed|compared|tested|roll|rolled)\b/i

export function choosePresenter(hook: Hook, channel: Channel): Presenter {
  if (FIRST_PERSON.test(hook.text) || /real (test|order|figures|numbers)/i.test(hook.note)) return "owner"
  return channel === "tiktok-shop" ? "hands" : "ai-presenter"
}

/** Research figures in a hook note become `sourced_figures` (owner re-checks them; linter warns). */
export function sourcedFigures(hook: Hook): string[] {
  if (!/£/.test(hook.text)) return []
  const src = /(ranges?|source)s?:?\s*([^)]+)/i.exec(hook.note)
  if (!src) return []
  const amounts = hook.text.match(/£\s?\d+(?:[–-]£?\s?\d+)?/g) ?? []
  return amounts.map((a) => `${a}: ${src[2].trim()}`)
}

export function priceLine(p: ProductFacts, book: PriceBook): string {
  const t = book.free_delivery_threshold
  const fee = book.delivery_fee
  if (t != null && p.price >= t) return `£${p.price}, free UK delivery`
  if (fee != null && t != null) return `£${p.price} + £${fee.toFixed(2)} UK delivery, free from £${t}`
  return `£${p.price}`
}

const hashtag = (s: string) => `#${s.toLowerCase().replace(/[^a-z0-9]/g, "")}`

export function buildFields(args: {
  store: StoreConfig
  book: PriceBook
  angle: Angle
  hook: Hook
  channel: Channel
  presenter: Presenter
  product: ProductFacts | null
}): ItemFields {
  const { book, angle, hook, channel, presenter, product, store } = args
  const facts = product?.facts.length ? product.facts : []
  const f1 = facts[0] ?? (product ? product.material : "the material and the spec on the label")
  const f2 = facts[1] ?? "how it's made, shown close up"
  const f3 = facts[2] ?? null
  const ownStore = channel !== "tiktok-shop"
  const dice = ownStore && book.dice_live ? "Every order has a 1 in 6 chance of being free (item price refunded, postage not). UK 18+. Terms in bio." : null
  const who = {
    owner: "Owner on camera (real person, real product, real numbers only)",
    "ai-presenter": "AI presenter, explainer only (never says they bought or used it). AI label ON",
    hands: "Hands only, product exactly as it ships",
    "creator-gifted": "Gifted creator (#ad)",
  }[presenter]

  const script = [
    `**Format:** ${CHANNEL_LABEL[channel]}, 9:16, 15–25 s. ${who}.`,
    `**Angle:** ${angle.id} "${angle.name}". **Hook:** ${hook.id}. Angle notes and hook notes are in the weekly brief (not linted here).`,
    "",
    `- **0–3 s · Hook.** ${presenter === "hands" ? "On-screen text" : "Say"}: "${hook.text}"`,
    `- **3–10 s · Show.** ${product ? `${product.title} in ${product.colour}, front-on, static camera.` : "The product category, close up."} Say: "${f1}."`,
    `- **10–17 s · Detail.** Close-up of the label and the fabric in plain window light. Say: "${f2}."${f3 ? ` Optional: "${f3}."` : ""}`,
    `- **17–22 s · Close.** ${ownStore ? 'Say: "Link in bio."' : 'Say: "Tap the product link for colours and sizes."'} Price and CTA are added in the editor (below).`,
  ].join("\n")

  const onScreen = [
    hook.text,
    ...(product ? [priceLine(product, book)] : []),
    ...(dice ? [dice] : []),
    ...(presenter === "ai-presenter" ? ["AI-generated presenter"] : []),
  ]
    .map((l) => `- ${l}`)
    .join("\n")

  const tags = product && channel !== "tiktok-shop" ? [hashtag(product.title)] : []
  const caption = [
    hook.text,
    product ? `${f1}. ${priceLine(product, book)}.` : "",
    dice ?? "",
    channel === "tiktok-shop" ? "Colours and sizes on the product page." : "",
    presenter === "ai-presenter" ? "AI-generated presenter." : "",
    tags.join(" "),
  ]
    .filter(Boolean)
    .join("\n")

  const prompt = presenter === "owner" ? "" : higgsfieldPrompt({ product, presenter, location: store.content.location, hook: hook.text, f1, f2 })
  return { hook: hook.text, script, on_screen: onScreen, caption, higgsfield_prompt: prompt }
}

export function higgsfieldPrompt(a: { product: ProductFacts | null; presenter: Presenter; location: string; hook: string; f1: string; f2: string }): string {
  const name = a.product?.title ?? "{{PRODUCT_NAME}}"
  const looks = a.product ? `${a.product.material}, colour ${a.product.colour}` : "{{SHAPE_COLOUR_MATERIAL}}"
  const ai = a.presenter === "ai-presenter"
  const refs = ai
    ? [
        `[image_1] = THE PRODUCT: ${name}. ${looks}. Front face shows {{LABEL_TEXT}}. Keep colour, sheen level, piping and seams exactly as in the reference; fabric may drape naturally but gets no extra shine.`,
        "",
        "[image_2] = THE PRESENTER: {{PRESENTER_SHEET}}, exactly as in the reference. Identity and outfit only, not its lighting.",
        "",
        `[image_3] = THE LOCATION: ${a.location}. Any posters or book spines show abstract shapes only, no letters or numbers. Relight the presenter with the room's light so they look physically present.`,
      ]
    : [
        `[image_1] = THE PRODUCT: ${name}. ${looks}. Front face shows {{LABEL_TEXT}}. Keep colour, sheen level, piping and seams exactly as in the reference; fabric may drape naturally but gets no extra shine.`,
        "",
        `[image_2] = THE LOCATION: ${a.location}. Any posters or book spines show abstract shapes only, no letters or numbers.`,
      ]
  const layout = ai
    ? "FRAME LAYOUT: presenter holds the product in the right hand, at chest height, front face square to the lens, label upright, level and readable in every frame. The product never spins, flips, opens or tilts."
    : "FRAME LAYOUT: two hands hold the product at the centre of the frame, front face square to the lens, label upright and readable in every frame. The product never spins, flips, opens or tilts."
  const beats = ai
    ? [
        /£|\d\s?%/.test(a.hook)
          ? "0–3s: presenter looks into the lens and speaks the opening line (the line itself is added as voiceover in the editor, because it contains a number)."
          : `0–3s: presenter looks into the lens and says: "${a.hook}"`,
        `3–10s: presenter lifts the product slightly toward the lens and says: "${a.f1}."`,
        `10–16s: slow push-in on the label and fabric while the presenter says: "${a.f2}."`,
        "16–end: presenter lowers the product to chest height and smiles; product still upright in frame.",
      ]
    : [
        "0–3s: hands bring the product into frame and hold it still.",
        "3–10s: one hand runs a fingertip slowly along the fabric; the label stays upright.",
        "10–16s: slow push-in on the label and the stitching.",
        "16–end: hands hold the product still at the centre of the frame.",
      ]
  return [
    ...refs,
    "",
    `CAMERA: vertical 9:16 smartphone video on a tripod at eye level, ${ai ? "waist-up framing" : "close framing on the hands and product"}, static camera, 20 seconds, real time, one continuous take, no cuts.`,
    "",
    layout,
    "",
    "ACTION (natural, unhurried, like a real person filming for followers, not posing):",
    ...beats,
    "",
    `${ai ? "Natural blinks, breathing, " : ""}five fingers on each hand, no frozen or mannequin moments.`,
    "Plain room light, ordinary smartphone footage, no glow, no sparkle, NO on-screen text.",
    "The only readable text in the video is the product label.",
    "",
    "AVOID: rotating/flipping/tilting the product; upside-down or mirrored label; product opening or deforming; objects passing through fingers; stiff or robotic movement; posed model expressions; readable letters in the background; letterbox bars.",
  ].join("\n")
}
