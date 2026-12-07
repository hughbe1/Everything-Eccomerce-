import { WaitlistForm } from "@/components/WaitlistForm";
import { config } from "@/lib/config";

const arrow = (
  <svg className="arrow" viewBox="0 0 16 10" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M0 5h15M11 1l4 4-4 4" />
  </svg>
);

export default function Home() {
  return (
    <>
      <div className="ann">Opening {config.launchDate} · UK delivery</div>
      <header className="hdr">
        <div className="wrap">
          <span className="logo">{config.brandName}</span>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          {/* eslint-disable-next-line @next/next/no-img-element -- static hero, sized by CSS; keeps the page dependency-free */}
          <img
            src="/img/hero.jpg"
            alt="A woman sitting on a made bed at dusk, smoothing a champagne silk pillowcase (AI-generated mock-up image)"
            fetchPriority="high"
          />
          <p className="ai-label">AI-generated mock-up image</p>
          <div className="wrap">
            <p className="eyebrow">{config.tagline}</p>
            <h1 id="hero-title">The silk sleep set, with every number on the label.</h1>
            <p className="lede">
              A 22 momme mulberry silk pillowcase and eye mask, gift-boxed and dispatched from the UK. We open on{" "}
              {config.launchDate}. Join the list and we’ll email you when the doors open.
            </p>
            <WaitlistForm source="hero" />
          </div>
        </section>

        <div className="strip">
          <ul className="wrap">
            <li>
              <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 18c4-1 6-6 9-6s5 5 9 6" /><path d="M4 12c4-1 6-6 9-6s5 5 9 6" /></svg>
              <span>22 momme, grade 6A mulberry silk</span>
            </li>
            <li>
              <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M3 8h13v10H3zM16 11h4l3 3v4h-7" /><circle cx="7" cy="19" r="2" /><circle cx="19" cy="19" r="2" /></svg>
              <span>Held and dispatched in the UK</span>
            </li>
            <li>
              <svg viewBox="0 0 26 26" aria-hidden="true"><rect x="4" y="9" width="18" height="13" /><path d="M4 13h18M13 9v13M13 9c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1" /></svg>
              <span>Gift-boxed as standard</span>
            </li>
            <li>
              <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M5 13l5 5 11-11" /></svg>
              <span>14-day returns on unused items</span>
            </li>
          </ul>
        </div>

        <section className="page" id="set" aria-labelledby="set-title">
          <div className="wrap split">
            <div>
              <div className="ph">
                {/* eslint-disable-next-line @next/next/no-img-element -- static product image */}
                <img
                  src="/img/set.jpg"
                  alt="Silk pillowcase, eye mask and pouch beside a midnight gift box (AI-generated mock-up image)"
                  loading="lazy"
                />
              </div>
              <p className="ai-label">AI-generated mock-up image. Launch photos will be of our own samples.</p>
            </div>
            <div>
              <span className="tag">First release</span>
              <h2 id="set-title">The Silk Sleep Set</h2>
              <p className="price">£59</p>
              <p className="muted">
                A silk pillowcase and eye mask in one box. The £59 includes the pouch and gift box. UK delivery is
                extra and the full total is shown before you pay.
              </p>
              <ul className="list">
                <li><span>Pillowcase</span><span>22 momme, 6A mulberry silk</span></li>
                <li><span>Contoured eye mask</span><span>Mulberry silk, soft band</span></li>
                <li><span>Pouch + gift box</span><span>Included</span></li>
                <li><span>Returns</span><span>14 days, unused</span></li>
              </ul>
            </div>
          </div>
        </section>

        <section className="page dice" aria-labelledby="dice-title">
          <div className="wrap">
            <svg className="face" viewBox="0 0 56 56" aria-hidden="true">
              <rect x="4" y="4" width="48" height="48" rx="6" />
              {[16, 28, 40].flatMap((y) => [18, 38].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="currentColor" />))}
            </svg>
            <p className="eyebrow">Roll a 6, your order’s free</p>
            <h2 id="dice-title" style={{ fontSize: "clamp(1.6rem, 3.4vw, 2.5rem)", margin: "10px 0 14px" }}>
              Every order gets one roll of the dice.
            </h2>
            <p className="muted">
              1 in 6 chance your order is free, terms to follow. Same price for everyone, with or without the roll.
              Full terms, including who can take part and dates, will be published before we open.
            </p>
          </div>
        </section>

        <section className="page guide" id="guide" aria-labelledby="guide-title">
          <div className="wrap">
            <p className="eyebrow">A two-minute guide</p>
            <h2 id="guide-title">How to read a silk label</h2>
            <p className="intro muted">
              Silk listings are full of numbers and grades. Here is what they mean, so you can compare any brand, ours
              included.
            </p>
            <div className="cols">
              <article>
                <h3>Momme (mm): the weight</h3>
                <p>
                  Momme is a Japanese unit for silk fabric weight. One momme is about 4.34 grams per square metre.
                  Higher momme means more silk in the weave: a denser, heavier fabric.
                </p>
                <p>
                  Pillowcases are commonly sold at 16 to 25 momme. 19 is a common mid-weight; 22 is denser and heavier.
                  If a listing doesn’t state the momme, ask.
                </p>
              </article>
              <article>
                <h3>Grade 6A: the fibre</h3>
                <p>
                  Raw silk is graded A, B or C by the length and evenness of the filaments, and the top grade is often
                  written as 6A. Longer, more even filaments make a smoother yarn with fewer joins.
                </p>
                <p>Grade describes the fibre; momme describes the fabric. A good label gives you both.</p>
              </article>
              <article>
                <h3>Mulberry silk and labels</h3>
                <p>
                  “Mulberry silk” comes from silkworms (Bombyx mori) fed on mulberry leaves. In the UK, the fibre
                  content on a textile label must be accurate, so “100% mulberry silk” is a claim you can hold a seller to.
                </p>
                <p>
                  If a product says it is OEKO-TEX certified, the label carries a certificate number you can look up on
                  the OEKO-TEX website.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="page join" id="join" aria-labelledby="join-title">
          <div className="wrap">
            <div>
              <p className="eyebrow">Opening {config.launchDate}</p>
              <h2 id="join-title">Be the first to know.</h2>
              <p className="muted">One email when we open, then occasional notes on new products. No spam, and you can leave any time.</p>
            </div>
            <WaitlistForm source="footer" />
          </div>
        </section>
      </main>

      <footer className="ftr">
        <div className="wrap">
          <div className="cols">
            <ul>
              <li><a href="#set">The Silk Sleep Set {arrow}</a></li>
              <li><a href="#guide">How to read a silk label</a></li>
            </ul>
            <ul>
              <li><a href={config.privacyUrl}>Privacy notice</a></li>
            </ul>
          </div>
          <p className="legal">
            {config.brandName} is a trading name of {config.legalEntity}. Images on this page are AI-generated mock-ups.
          </p>
          <div className="wordmark" aria-hidden="true">{config.brandName}</div>
        </div>
      </footer>
    </>
  );
}
