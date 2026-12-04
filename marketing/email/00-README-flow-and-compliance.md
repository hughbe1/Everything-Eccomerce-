# Waitlist email sequence: setup + PECR checklist

> Written 2026-12-04. **DRAFT, nothing sent.** Tool: Klaviyo free tier (limits to re-verify on klaviyo.com/pricing before sign-up; the site was not reachable from this environment on 2026-12-04).
> Overlap note: agent A7 also drafts a launch email + 3-email welcome in `content/email/`. Proposal for the coordinator: use this folder for the
> waitlist/pre-launch marketing sequence and A7's for anything the storefront sends (order and transactional emails). See `handover/notes/marketing.md`.

## The sequence
| # | File | Type | When | Goal | Main KPI |
|---|---|---|---|---|---|
| 1 | `01-welcome.md` | Flow | Immediately on sign-up | Confirm, set expectations, one question to start a conversation | Click rate, replies |
| 2 | `02-label-checklist.md` | Flow | Sign-up + 2 days | Give real value (the 5-point silk label checklist) | Click rate |
| 3 | `03-samples-first.md` | Flow | Sign-up + 5 days | Founder story: why we test samples before selling | Replies, click rate |
| 4 | `04-roll-a-6.md` | Campaign (whole list) | Week 2, Thu 17 Dec, 19:30 | Explain the offer honestly with full terms | Click rate |
| 5 | `05-christmas-week.md` | Campaign | Tue 22 Dec, 10:00 | Keep the list warm through the holiday gap; behind-the-scenes photos | Click rate, unsubscribes |
| 6 | `06-launch-eve.md` | Campaign | Day before launch, 19:30 | Early access tomorrow, what to expect | Click rate |
| 7 | `07-launch-day.md` | Campaign | Launch day, 08:00 (waitlist) | First orders | Placed-order rate |
People who join late get the flow (1–3) plus whichever campaigns are still ahead. Suppress the flow's emails 2–3 for anyone who joins after launch-eve (they get the store's normal welcome flow instead).

Targets (from `../FUNNELS.md` §A): click rate ≥ 6.5% (Klaviyo 2026 welcome average, re-verify); unsubscribe < 1% per send (our assumption); launch-week placed-order rate 5% of the waitlist (our assumption).

## PECR + UK GDPR checklist (every email; `knowledge/10-legal-ops` §2)
- [ ] **Consent:** sent only to people who ticked an **unticked** box on the waitlist form. Record of consent stored (email, consent text, timestamp, source): A4 already stores this. The ICO says pre-ticked boxes, silence or inactivity are not consent (ico.org.uk, guidance on direct marketing using electronic mail, checked via search 2026-12-04).
- [ ] **No soft opt-in assumptions:** waitlist people are not customers yet, so soft opt-in does not apply. Consent only.
- [ ] **Sender identity:** "From" name = {{BRAND_NAME}}; footer names Quiet Space Ltd.
- [ ] **Working unsubscribe** in every email (one click), honoured straight away; also "reply STOP" is honoured manually.
- [ ] **Company details** in the footer (Companies Act trading disclosure rules: company name, number, registered office; re-verify wording with the accountant/solicitor).
- [ ] **Privacy notice link** in the footer.
- [ ] **No health/sleep/skin claims, no fake urgency, no countdown timers, no "was" prices** (DMCC; brand voice).
- [ ] **Dice-roll emails** include the significant terms (CAP Code 8.17): 1 in 6 chance · UK residents 18+ · one roll per order · refund of item price, not postage, to the original payment method within 3 working days · start/end dates · promoter Quiet Space Ltd · link to full T&Cs.
- [ ] **Tracking pixels/open tracking** are covered in the privacy notice (A7's draft).

## Consent wording proposal for the waitlist form (A4 owns the form; send there via the coordinator)
> ☐ Yes, email me about {{BRAND_NAME}}'s launch, new products and offers. I can unsubscribe at any time. [Privacy notice]

## Shared footer (paste into the Klaviyo template)
```
You're getting this because you joined the {{BRAND_NAME}} waitlist at {{DOMAIN}}.
Unsubscribe in one click: {% unsubscribe %} · Privacy notice: {{DOMAIN}}/privacy
{{BRAND_NAME}} is a trading name of Quiet Space Ltd, registered in England and Wales, company no. {{COMPANY_NUMBER}}.
Registered office: {{REGISTERED_ADDRESS}}.
```
(Tag syntax `{% unsubscribe %}` is Klaviyo's; re-verify in the template editor.)

## Voice reminders (brand.md §2)
Calm, precise, honest. Short sentences. Numbers over adjectives. Sign off as a person ("{{FOUNDER_FIRST_NAME}}, founder"). Plain-text look beats heavy design for the first emails (one photo max).
