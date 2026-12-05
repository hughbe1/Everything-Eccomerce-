# Higgsfield AI: ecommerce video ad set-up (for later)

> **Status: parked (owner, 2026-12-05).** Don't make videos yet: suppliers, products, volumes and distribution come first. Use this once a product, its real photos and its live product page exist.
> Owner's working notes from Higgsfield's guide "How to Make Ecommerce Video Ads with AI" (published 9 Nov 2026): https://higgsfield.ai/blog/ai-ecommerce-ads-2026. Higgsfield checked the platform specs on 10 Nov 2026. **Re-verify specs, disclosure rules and credit costs before each campaign.**
> Our own rules apply on top (see the end of this file): no health/sleep claims, no AI person posing as a customer, the offer must exist on the page.

## TL;DR workflow
1. Pick one product and one platform. Note that platform's format and safe zone.
2. Write 5 hooks + 1 offer. The offer must already exist on the product page.
3. Generate a 9:16 clip in Higgsfield with the real product photo as a reference.
4. Add price, offer and CTA in the editor, **never in the AI prompt**.
5. Make 3–5 test versions; change one element in each.
6. QA every frame against the product photo and the product page, then export.

## 0. Inputs checklist (before opening Higgsfield)
- [ ] Product photo: front-on, every word on the label sharp. (With only a product page URL, Marketing Studio's Product Link tool can build an ad from the link.)
- [ ] Live product page showing the current price and discount. The price in the ad must match the page.
- [ ] One target platform: Instagram Reels (Meta), TikTok In-Feed or TikTok Shop.
- [ ] Optional for Seedance: a presenter character sheet and a location photo.
Tip: pick the product with the clearest packaging and a single price.

## 1. Platform specs (Higgsfield, checked 10 Nov 2026)
| Requirement | Instagram Reels ads (Meta) | TikTok In-Feed ads (non-Spark) |
|---|---|---|
| Aspect ratio | 9:16 | 9:16 recommended (16:9, 1:1 accepted) |
| Resolution | 1440 × 2560 recommended | 540 × 960 minimum |
| Max length | 15 min | 10 min |
| File | MP4/MOV, ≤ 4 GB | MP4/MOV/MPEG/3GP/AVI, ≤ 500 MB |
| Safe zone | No text/logos in top 14%, bottom 35%, 6% each side | Varies by caption length/format; use TikTok's safe-zone templates |
| Reference | Meta Ads Guide | TikTok Business Help Center |

### AI disclosure (as of Nov 2026)
- **TikTok ads:** a fully AI-generated video counts as significantly AI-edited. Use the AIGC label or your own disclaimer/caption/watermark/sticker. Undisclosed = can be rejected or restricted.
- **TikTok Shop:** turn on the "AI-generated content" toggle or add on-screen text. (Higgsfield says the toggle doesn't demote content.)
- **Meta:** adds an "AI info" label automatically when it detects third-party generative AI (three-dot menu → About this ad).

### TikTok Shop "misleading AI" rules: AI must not
- change the product's size, colour, material, shape, quantity or features
- turn a flat product into fake 3D or rotating visuals
- add glow or sparkle the real item doesn't have
- make a static product look animated
"Product not as described" is a listed violation: show the product exactly as the buyer receives it.

## 2. Hook and offer
- Hook = first line. Offer = what the buyer gets for acting now.
- Write 5 hooks, ideally from words printed on the packaging, so the video matches the box.
- Keep one offer fixed while testing hooks (e.g. a bundle + free delivery). It must exist on the store.
- No exaggerated/guaranteed results, no absolutes like "Number 1" (TikTok blocks them; UK law too).
Hook patterns: product fact as a statement · action triplet · reframe · POV/nostalgia line · question with a punchy answer.

## 3. Generating the clip
**Route A: Marketing Studio templates (no prompt writing).** Marketing Studio → video category (Motion, UGC, TikTok) → pick a template in the size you want (output keeps its ratio) → Recreate → *Replace product*: upload the photo → optional *Describe your edit* (swap avatar, hook, setting) → Recreate (credit cost on the button). Best for a finished layout fast.

**Route B: Seedance 2.5 with references (custom scene).** Video → Model: Seedance 2.5 → References tab → add image/video/audio refs → length 4–30 s, 480p/720p/1080p, 9:16, sound on/off → check credits → Generate. Best for a specific scene, recurring presenter or fixed location.
Guide's test: 3 image refs (product, presenter sheet, room), 10 s, 1080p, 9:16, sound on = **160 credits per clip** (Higgsfield, 10 Nov 2026).

## 4. Keeping packaging and labels accurate
Higgsfield's 6-take test: the label stayed upright in every static-camera take and broke in both walking-selfie takes, even with a strict prompt rule. **Use a static camera.**
| Problem | Write this instead |
|---|---|
| Label turns sideways/upside down | Product held still at chest height, front face square to the lens, static camera on a tripod |
| Packaging splits/opens wrongly | Describe the real mechanism (what moves, which edge; "the case never opens") |
| Whole product spins | Don't ask for rotation; only the moving part moves |
| Random letters on posters/books | "Posters and book spines show only abstract shapes, no letters or numbers" |
| Product looks glossier/glows | "No glow, no sparkle, plain room light" |

### Seedance prompt template (adapt per product)
```
[image_1] = THE PRODUCT: <name>. <shape, colour, material>. Front face shows <exact label text>.
<Where any opening/slot/button is, and which edge it is on.> Keep shape, colour, size and label exactly as in the reference.

[image_2] = THE PRESENTER: <identity + outfit details>, exactly as in the reference. Identity and outfit only, not its lighting.

[image_3] = THE LOCATION: <room description>. Any posters/books show abstract shapes only, no letters or numbers.
Relight the presenter with the room's light so they look physically present.

CAMERA: vertical 9:16 smartphone video on a tripod at eye level, full frame, <framing e.g. waist-up>,
static camera, <N> seconds, real time, one continuous take, no cuts.

FRAME LAYOUT: presenter holds the product in <hand>, at chest height, front face square to the lens,
label upright, level and readable in every frame. The product never spins, flips, opens or tilts.

ACTION (natural, unhurried, like a real person filming for followers, not posing):
0–Xs: <beat 1 + spoken hook line>
X–Ys: <beat 2: show how the product really works>
Y–Zs: <beat 3: use / reaction>
Z–end: <closing beat, product still upright in frame>

Natural blinks, breathing, five fingers on each hand, no frozen or mannequin moments.
Plain room light, ordinary smartphone footage, no glow, no sparkle, NO on-screen text.
The only readable text in the video is the product label.

AVOID: rotating/flipping/tilting the product; upside-down or mirrored label; product opening or deforming;
objects passing through fingers; stiff or robotic movement; posed model expressions; readable letters
in the background; letterbox bars.
```
Silk note for us: fabric drapes and moves, so "keep shape" means keep colour, sheen level, piping and seams as in the photo; no extra shine.

## 5. Price and CTA (in the editor, never the prompt)
- Model-drawn text comes out wrong (Seedance drew letters on a poster even when banned).
- Add price, offer and CTA in the editor or Ads Manager, inside the safe zone.
- Match the landing page exactly (e.g. "up to 50% off" in the ad vs "30%" on the site is not allowed).
- One CTA per version.

## 6. Test versions (one variable at a time)
| Version | Hook | Offer | What changes |
|---|---|---|---|
| A | Hook 1 | Offer 1 | Baseline |
| B | Hook 2 | Offer 1 | Hook only |
| C | Hook 3 | Offer 1 | Hook only |
| D | Winner A–C | Offer 2 | Offer only |
| E | Winner A–C | Offer 2 | First frame (e.g. label close-up vs presenter) |
Test the hook first. Every test gets an EXP-### file (`experiments/`).

## 7. Pre-publish QA (every version, frame by frame)
- [ ] Label: every word correct and upright in every frame
- [ ] Shape and colour match the product photo; nothing added or removed
- [ ] Background: no stray letters, logos or brand names
- [ ] Price and offer identical to the product page
- [ ] Disclosure: TikTok AIGC label / TikTok Shop toggle / on-screen AI note
- [ ] Export: 9:16, text inside the safe zone, within the file size limit
- [ ] Watched on an actual phone before posting

## 8. Our rules on top (from `CLAUDE.md` §3 rule 8 and `knowledge/10-legal-ops`)
- No health or sleep-outcome claims in hooks or voiceover ("sleep better", "fewer wrinkles", "cooler sleep guaranteed").
- An AI presenter explains; it never says "I bought this" or poses as a customer (§4 of `05-creative-content/CLAUDE.md`).
- The dice offer in an ad uses the exact wording and dates of the live promotion terms, and only on channels where the promotion runs.
- No "Number 1", "best-selling" or "most chosen" without real data behind it.

Related Higgsfield resources (from the guide): Marketing Studio (templates + Product Link), Higgsfield Academy, and the guides "How to Produce 100+ Creative Ads Without a Team", "Video Ads for Small Business", "Product Videos with AI", "Ecommerce Catalog Automation".
