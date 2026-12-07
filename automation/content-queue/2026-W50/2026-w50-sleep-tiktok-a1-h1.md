---
id: "2026-w50-sleep-tiktok-a1-h1"
week: "2026-W50"
store: "sleep"
channel: "tiktok"
angle: "A1"
angle_name: "The luxury markup"
hook_id: "H1"
product: "silk-sleep-set"
presenter: "ai-presenter"
ai_disclosed: true
sourced_figures: ["£89–£149: `optimization/ROUNDS.md` S5, S10; re-check before each use","£59: `optimization/ROUNDS.md` S5, S10; re-check before each use"]
claim_evidence: null
status: "draft"
generated_by: "template"
lint: "warn"
created: "2026-12-07"
---

# A1 H1 · TikTok (organic) · DRAFT

> Edit the text below if you like, then run `npm run content:approve -- 2026-w50-sleep-tiktok-a1-h1` (re-checks compliance first). After posting: `npm run content:posted -- 2026-w50-sleep-tiktok-a1-h1 --url <link>`.

## Hook

Silk sets at department stores often cost £89–£149. Here's what's on our label for £59.

## Script

**Format:** TikTok (organic), 9:16, 15–25 s. AI presenter, explainer only (never says they bought or used it). AI label ON.
**Angle:** A1 "The luxury markup". **Hook:** H1. Angle notes and hook notes are in the weekly brief (not linted here).

- **0–3 s · Hook.** Say: "Silk sets at department stores often cost £89–£149. Here's what's on our label for £59."
- **3–10 s · Show.** The Silk Sleep Set in Champagne, front-on, static camera. Say: "100% grade 6A mulberry silk, 22 momme pillowcase, 19 momme mask."
- **10–17 s · Detail.** Close-up of the label and the fabric in plain window light. Say: "Silk on both sides of the pillowcase, with a hidden zip." Optional: "Gift-boxed as standard, with an optional gift card and prices left off the delivery note."
- **17–22 s · Close.** Say: "Link in bio." Price and CTA are added in the editor (below).

## On-screen text (add in the editor, inside the safe zone)

- Silk sets at department stores often cost £89–£149. Here's what's on our label for £59.
- £59, free UK delivery
- AI-generated presenter

## Caption

Silk sets at department stores often cost £89–£149. Here's what's on our label for £59.
100% grade 6A mulberry silk, 22 momme pillowcase, 19 momme mask. £59, free UK delivery.
AI-generated presenter.
#thesilksleepset

## Higgsfield prompt (video parked, D-030: prompt only)

```text
[image_1] = THE PRODUCT: The Silk Sleep Set. 100% mulberry silk (22 momme case, 19 momme mask), colour Champagne. Front face shows {{LABEL_TEXT}}. Keep colour, sheen level, piping and seams exactly as in the reference; fabric may drape naturally but gets no extra shine.

[image_2] = THE PRESENTER: {{PRESENTER_SHEET}}, exactly as in the reference. Identity and outfit only, not its lighting.

[image_3] = THE LOCATION: a calm bedroom in warm neutral tones, made bed with plain linen, soft daylight from a window on the left. Any posters or book spines show abstract shapes only, no letters or numbers. Relight the presenter with the room's light so they look physically present.

CAMERA: vertical 9:16 smartphone video on a tripod at eye level, waist-up framing, static camera, 20 seconds, real time, one continuous take, no cuts.

FRAME LAYOUT: presenter holds the product in the right hand, at chest height, front face square to the lens, label upright, level and readable in every frame. The product never spins, flips, opens or tilts.

ACTION (natural, unhurried, like a real person filming for followers, not posing):
0–3s: presenter looks into the lens and speaks the opening line (the line itself is added as voiceover in the editor, because it contains a number).
3–10s: presenter lifts the product slightly toward the lens and says: "100% grade 6A mulberry silk, 22 momme pillowcase, 19 momme mask."
10–16s: slow push-in on the label and fabric while the presenter says: "Silk on both sides of the pillowcase, with a hidden zip."
16–end: presenter lowers the product to chest height and smiles; product still upright in frame.

Natural blinks, breathing, five fingers on each hand, no frozen or mannequin moments.
Plain room light, ordinary smartphone footage, no glow, no sparkle, NO on-screen text.
The only readable text in the video is the product label.

AVOID: rotating/flipping/tilting the product; upside-down or mirrored label; product opening or deforming; objects passing through fingers; stiff or robotic movement; posed model expressions; readable letters in the background; letterbox bars.
```

## Compliance check

- ⚠️ warn `sourced-figure` (hook): £89 is a research figure: re-check the source before posting · "rtment stores often cost £89–£149. Here's what's on o"
- ⚠️ warn `sourced-figure` (hook): £149 is a research figure: re-check the source before posting · "nt stores often cost £89–£149. Here's what's on our la"
- ⚠️ warn `sourced-figure` (script): £89 is a research figure: re-check the source before posting · "rtment stores often cost £89–£149. Here's what's on o"
- ⚠️ warn `sourced-figure` (script): £149 is a research figure: re-check the source before posting · "nt stores often cost £89–£149. Here's what's on our la"
- ⚠️ warn `sourced-figure` (on_screen): £89 is a research figure: re-check the source before posting · "rtment stores often cost £89–£149. Here's what's on o"
- ⚠️ warn `sourced-figure` (on_screen): £149 is a research figure: re-check the source before posting · "nt stores often cost £89–£149. Here's what's on our la"
- ⚠️ warn `sourced-figure` (caption): £89 is a research figure: re-check the source before posting · "rtment stores often cost £89–£149. Here's what's on o"
- ⚠️ warn `sourced-figure` (caption): £149 is a research figure: re-check the source before posting · "nt stores often cost £89–£149. Here's what's on our la"
- ⚠️ warn `unfilled-placeholder` (higgsfield_prompt): Fill in from the real product photo before generating the video (D-030: video is parked) · "mpagne. Front face shows {{LABEL_TEXT}}. Keep colour, sheen leve"
