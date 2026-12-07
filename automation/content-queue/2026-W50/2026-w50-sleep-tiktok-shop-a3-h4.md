---
id: "2026-w50-sleep-tiktok-shop-a3-h4"
week: "2026-W50"
store: "sleep"
channel: "tiktok-shop"
angle: "A3"
angle_name: "Hair"
hook_id: "H4"
product: "silk-pillowcase"
presenter: "hands"
ai_disclosed: false
sourced_figures: []
claim_evidence: null
status: "draft"
generated_by: "template"
lint: "warn"
created: "2026-12-07"
---

# A3 H4 · TikTok Shop video · DRAFT

> Edit the text below if you like, then run `npm run content:approve -- 2026-w50-sleep-tiktok-shop-a3-h4` (re-checks compliance first). After posting: `npm run content:posted -- 2026-w50-sleep-tiktok-shop-a3-h4 --url <link>`.

## Hook

Your pillowcase is the most-used thing you own.

## Script

**Format:** TikTok Shop video, 9:16, 15–25 s. Hands only, product exactly as it ships.
**Angle:** A3 "Hair". **Hook:** H4. Angle notes and hook notes are in the weekly brief (not linted here).

- **0–3 s · Hook.** On-screen text: "Your pillowcase is the most-used thing you own."
- **3–10 s · Show.** Silk Pillowcase in Champagne, front-on, static camera. Say: "22 momme, grade 6A, 100% mulberry silk on both sides."
- **10–17 s · Detail.** Close-up of the label and the fabric in plain window light. Say: "Hidden zip closure." Optional: "Standard (50 × 75 cm) or King (50 × 90 cm)."
- **17–22 s · Close.** Say: "Tap the product link for colours and sizes." Price and CTA are added in the editor (below).

## On-screen text (add in the editor, inside the safe zone)

- Your pillowcase is the most-used thing you own.
- £39, free UK delivery

## Caption

Your pillowcase is the most-used thing you own.
22 momme, grade 6A, 100% mulberry silk on both sides. £39, free UK delivery.
Colours and sizes on the product page.

## Higgsfield prompt (video parked, D-030: prompt only)

```text
[image_1] = THE PRODUCT: Silk Pillowcase. 100% mulberry silk, 22 momme, colour Champagne. Front face shows {{LABEL_TEXT}}. Keep colour, sheen level, piping and seams exactly as in the reference; fabric may drape naturally but gets no extra shine.

[image_2] = THE LOCATION: a calm bedroom in warm neutral tones, made bed with plain linen, soft daylight from a window on the left. Any posters or book spines show abstract shapes only, no letters or numbers.

CAMERA: vertical 9:16 smartphone video on a tripod at eye level, close framing on the hands and product, static camera, 20 seconds, real time, one continuous take, no cuts.

FRAME LAYOUT: two hands hold the product at the centre of the frame, front face square to the lens, label upright and readable in every frame. The product never spins, flips, opens or tilts.

ACTION (natural, unhurried, like a real person filming for followers, not posing):
0–3s: hands bring the product into frame and hold it still.
3–10s: one hand runs a fingertip slowly along the fabric; the label stays upright.
10–16s: slow push-in on the label and the stitching.
16–end: hands hold the product still at the centre of the frame.

five fingers on each hand, no frozen or mannequin moments.
Plain room light, ordinary smartphone footage, no glow, no sparkle, NO on-screen text.
The only readable text in the video is the product label.

AVOID: rotating/flipping/tilting the product; upside-down or mirrored label; product opening or deforming; objects passing through fingers; stiff or robotic movement; posed model expressions; readable letters in the background; letterbox bars.
```

## Compliance check

- ⚠️ warn `unfilled-placeholder` (higgsfield_prompt): Fill in from the real product photo before generating the video (D-030: video is parked) · "mpagne. Front face shows {{LABEL_TEXT}}. Keep colour, sheen leve"
