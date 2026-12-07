// Homepage: sections from the approved prototype (mockups/sleep-store/index.html, v2). Prices from Medusa.
// Left out on purpose: the newsletter form (no email tool connected yet) and the "16p a night" line.
import Image from "next/image";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { listProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/money";
import { promotionTerms } from "@/lib/promotion";
import { ProductCard } from "@/components/ProductCard";
import s from "@/components/home/home.module.css";

const HOME_RANGE = ["silk-sleep-set", "silk-pillowcase", "contoured-eye-mask"];

export default async function Home() {
  const products = await listProducts();
  const byHandle = Object.fromEntries(products.map((p) => [p.handle, p]));
  const set = byHandle["silk-sleep-set"];
  const pillowcase = byHandle["silk-pillowcase"];
  const mask = byHandle["contoured-eye-mask"];
  const range = HOME_RANGE.map((h) => byHandle[h]).filter(Boolean);
  const setPrice = set ? formatPrice(set.pricePence) : null;
  const separately = pillowcase && mask ? pillowcase.pricePence + mask.pricePence : null;
  const saving = set && separately && separately > set.pricePence ? separately - set.pricePence : null;
  const companyNumber = process.env.NEXT_PUBLIC_COMPANY_NUMBER;

  return (
    <>
      <div className={s.hero}>
        <Image
          src="/img/hero.jpg"
          alt="A woman sitting on a made bed at dusk, smoothing a champagne silk pillowcase"
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          quality={70}
        />
        <div className="wrap">
          <p className="eyebrow">{brand.tagline}</p>
          <h1>The silk sleep set, with every number on the label.</h1>
          <p>
            A 22 momme mulberry silk pillowcase and eye mask, gift-boxed and dispatched from our UK stock.
            {brand.promotion.enabled && ` ${brand.promotion.short}`}
          </p>
          <Link className={`btn ${s.light}`} href="/products/silk-sleep-set">
            Shop the set{setPrice ? ` · ${setPrice}` : ""}
            <svg className={s.arrow} viewBox="0 0 16 10" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M0 5h15M11 1l4 4-4 4" />
            </svg>
          </Link>
        </div>
        <span className={s.proto}>AI-generated mock-up image</span>
      </div>

      <div className={s.strip}>
        <ul className="wrap">
          <li>
            <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 18c4-1 6-6 9-6s5 5 9 6" /><path d="M4 12c4-1 6-6 9-6s5 5 9 6" /></svg>
            <span>22 momme, grade 6A mulberry silk</span>
          </li>
          <li>
            <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M3 8h13v10H3zM16 11h4l3 3v4h-7" /><circle cx="7" cy="19" r="2" /><circle cx="19" cy="19" r="2" /></svg>
            <span>Dispatched from the UK in {brand.shipping.dispatchDays}</span>
          </li>
          <li>
            <svg viewBox="0 0 26 26" aria-hidden="true"><rect x="4" y="9" width="18" height="13" /><path d="M4 13h18M13 9v13M13 9c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1" /></svg>
            <span>Gift-boxed as standard with a handwritten card</span>
          </li>
          <li>
            <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M5 13l5 5 11-11" /></svg>
            <span>Woven in China from mulberry silk, held and dispatched in the UK</span>
          </li>
        </ul>
      </div>

      <section className={s.sec}>
        <div className="wrap">
          <div className={s.secHead}>
            <h2>Three small things. One better night’s ritual.</h2>
            <p>We make fewer things, properly. Start with the set, or upgrade one piece at a time.</p>
          </div>
          <div className="range">
            {range.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <p className={s.shopAll}>
            <Link href="/shop" className="btn ghost">
              Shop all, including the Pillowcase Pair
            </Link>
          </p>
        </div>
      </section>

      {brand.promotion.enabled && set && (
        <section className={`${s.sec} ${s.offer}`}>
          <div className={`wrap ${s.grid2}`}>
            <div className={s.ph}>
              <Image src="/img/set.jpg" alt="The Silk Sleep Set laid out with its gift box (AI-generated mock-up image)" fill sizes="(max-width: 860px) 100vw, 50vw" />
            </div>
            <div>
              <p className="eyebrow">Roll a 6, your order’s free</p>
              <h2>{brand.promotion.short}</h2>
              <p className={s.lede}>
                After you pay, our server rolls one dice for your order and the result appears on your confirmation page and
                email. Roll a 6 and we refund the full price of your items within 3 working days. The price is the same whether
                you roll or not.
              </p>
              <ul className={s.incl}>
                {pillowcase && (
                  <li><span>Mulberry silk pillowcase, 22 momme</span><span>{formatPrice(pillowcase.pricePence)}</span></li>
                )}
                {mask && (
                  <li><span>Contoured silk eye mask</span><span>{formatPrice(mask.pricePence)}</span></li>
                )}
                <li><span>Silk travel pouch and midnight gift box</span><span>Included</span></li>
                <li className={s.gift}><span>Your dice roll: 1 in 6 chance the order is free</span><span>Items refunded</span></li>
              </ul>
              <div className={s.pricing}>
                <strong>{setPrice}</strong>
                {saving && <span>{formatPrice(saving)} less than buying the pieces separately</span>}
              </div>
              <Link className="btn block" href="/products/silk-sleep-set" style={{ marginTop: 18 }}>
                Build your set
              </Link>
              <p className={s.fine}>
                {promotionTerms()} Everyday prices: we don’t run sales, so nobody pays more than anyone else.{" "}
                <Link href={brand.promotion.termsPath}>Full terms</Link>
              </p>
              <div className={s.rolllog}>
                <b>The roll log.</b> Once we’re trading, we publish every Monday: orders rolled, sixes rolled and refunds paid.
                Real numbers only.
              </div>
            </div>
          </div>
        </section>
      )}

      <section className={s.sec}>
        <div className="wrap">
          <div className={s.secHead}>
            <h2>How we compare, honestly.</h2>
            <p>Real silk is sold at three price levels in the UK. Here is where we sit, and what the difference pays for.</p>
          </div>
          <div className={s.cmpWrap}>
            <table className={s.cmp}>
              <thead>
                <tr>
                  <td />
                  <th scope="col" className={s.us}>{brand.name}</th>
                  <th scope="col">Luxury silk brands</th>
                  <th scope="col">Value silk brands</th>
                  <th scope="col">Budget “silky” cases</th>
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">Fabric</th><td className={s.us}>100% mulberry silk</td><td>100% mulberry silk</td><td>100% mulberry silk</td><td>Often polyester satin</td></tr>
                <tr><th scope="row">Weight</th><td className={s.us}>22 momme, stated</td><td>19–25 momme</td><td>19–22 momme, sometimes stated</td><td>Rarely stated</td></tr>
                <tr><th scope="row">Grade</th><td className={s.us}>6A, stated</td><td>6A</td><td>Varies</td><td>Not stated</td></tr>
                <tr><th scope="row">Gift-boxed</th><td className={s.us}>Yes, with a handwritten card</td><td>Usually</td><td>Sometimes</td><td>Rarely</td></tr>
                <tr><th scope="row">Ships from</th><td className={s.us}>UK, {brand.shipping.dispatchDays.replace(" working days", " days")}</td><td>UK</td><td>UK or overseas</td><td>Often overseas, 7–15 days</td></tr>
                <tr><th scope="row">Case + mask set</th><td className={s.us}>{setPrice ?? "—"}</td><td>£89–£149</td><td>£40–£50</td><td>£10–£25</td></tr>
              </tbody>
            </table>
          </div>
          <p className={s.src}>
            Price ranges from UK retailer and brand listings, checked 4 Dec 2026; no brand is named. Our specs are planned and are
            verified when samples arrive.
          </p>
          <div className={s.why}>
            <div><b>Two pieces, not one</b>A contoured silk eye mask and a silk travel pouch come in the set.</div>
            <div><b>Ready to give</b>A rigid midnight gift box and a handwritten card, prices hidden.</div>
            <div><b>UK stock</b>Held in the UK and dispatched in {brand.shipping.dispatchDays}, tracked.</div>
            <div><b>Numbers you can check</b>Momme and grade on every product, and a certificate number once verified.</div>
          </div>
        </div>
      </section>

      <section className={`${s.sec} ${s.mat}`} id="materials">
        <div className={`wrap ${s.matGrid}`}>
          <div className={s.matPh}>
            <Image src="/img/silk.jpg" alt="Close-up of champagne mulberry silk folds (AI-generated mock-up image)" fill sizes="(max-width: 860px) 100vw, 50vw" />
          </div>
          <div>
            <p className="eyebrow">Our silk</p>
            <h2 className={s.h2}>Four numbers we put on every label.</h2>
            <p className="muted" style={{ marginTop: 14, maxWidth: "48ch" }}>
              Most silk is sold on adjectives. We would rather show you the numbers, so you can compare us with anyone.
            </p>
            <div className={s.specs}>
              <div className={s.spec}><b>22</b><span>Momme: the weight. Heavier silk lasts longer.</span></div>
              <div className={s.spec}><b>6A</b><span>The top grade for long, even mulberry fibres.</span></div>
              <div className={s.spec}><b>100%</b><span>Mulberry silk on both sides. No satin backing.</span></div>
              <div className={s.spec}><b>30°</b><span>Gentle machine wash in the pouch it comes in.</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className={`${s.sec} ${s.band}`} id="ritual">
        <div className="wrap">
          <div className={s.secHead}>
            <h2>The ritual takes three minutes.</h2>
            <p>Nothing new to learn. Just a nicer version of what you already do.</p>
          </div>
          <div className={s.steps}>
            <div className={s.step}><h3>Change the case</h3><p>Slip the silk case on. The hidden zip keeps it flat all night.</p></div>
            <div className={s.step}><h3>Dim the room</h3><p>Lights low, phone down. The contoured mask keeps the dark in without pressing on your eyes.</p></div>
            <div className={s.step}><h3>Pack it for later</h3><p>Travelling? It all folds into the silk pouch, so the ritual comes with you.</p></div>
          </div>
        </div>
      </section>

      <section className={s.sec}>
        <div className={`wrap ${s.honest}`}>
          <div>
            <p className="eyebrow">Reviews</p>
            <h2 className={s.h2}>We’re new, so we won’t pretend otherwise.</h2>
          </div>
          <div className={s.box}>
            <p className="eyebrow">How reviews work here</p>
            <p>Reviews will appear here from verified orders only. We never write, buy or filter them, and we show the bad ones too.</p>
            <p className="muted">Until then, every spec is printed on the product page, and you have {brand.returnsDays} days to change your mind.</p>
          </div>
          <div />
          <div className={s.box}>
            <p className="eyebrow">Who you’re buying from</p>
            <p>
              {brand.name} is a trading name of {brand.legalEntity}, registered in England and Wales
              {companyNumber ? ` (company number ${companyNumber})` : " (company number shown here once incorporated)"}. Returns go
              to a UK address.
            </p>
            <p className="muted">Questions are answered by a real person, usually within one working day.</p>
          </div>
        </div>
      </section>

      <section className={s.sec} style={{ paddingTop: 0 }}>
        <div className={`wrap ${s.faq}`}>
          <div className={s.secHead}><h2>Questions</h2></div>
          <details><summary>What does “22 momme” mean?</summary><div className={s.ans}>Momme is the weight of the silk. 19 is common, 22 is heavier and more durable, and 25 is the top end. We state the momme on every product.</div></details>
          <details><summary>Where do orders ship from, and where is it made?</summary><div className={s.ans}>The silk is woven and sewn in China from mulberry silk. We hold the stock in the UK and dispatch within {brand.shipping.dispatchDays}. {brand.shipping.method} is free over {formatPrice(brand.shipping.freeOverPence)}; otherwise it is {formatPrice(brand.shipping.flatPence)}, shown before checkout. We deliver to {brand.shipping.area}.</div></details>
          {brand.promotion.enabled && (
            <details><summary>How does the dice roll work?</summary><div className={s.ans}>After you pay, our server rolls once for your order. You see the result on the confirmation page and in your email. A 6 (a 1 in 6 chance) means we refund the price of your items within 3 working days. UK delivery addresses, 18+, one roll per order. <Link href={brand.promotion.termsPath}>Full terms</Link>.</div></details>
          )}
          <details><summary>How do I wash silk?</summary><div className={s.ans}>Turn it inside out, put it in the pouch, and machine wash at 30° on a delicate cycle with a pH-neutral detergent. Dry flat, away from direct sun.</div></details>
          <details><summary>Can I return it?</summary><div className={s.ans}>Yes. You have {brand.returnsDays} days from delivery to change your mind. <Link href="/policies/returns">Returns policy</Link>.</div></details>
          <p className={s.faqMore}><Link href="/pages/faq">All questions</Link></p>
        </div>
      </section>
    </>
  );
}
