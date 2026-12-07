import Link from "next/link";
import { brand } from "@/lib/brand";
import { CookieSettingsLink } from "@/components/ConsentBanner";

export function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="cols">
          <nav aria-label="Shop">
            <h2 className="ftr-h">Shop</h2>
            <ul>
              <li><Link href="/shop">All products</Link></li>
              <li><Link href="/products/silk-sleep-set">The Silk Sleep Set</Link></li>
              <li><Link href="/cart">Bag</Link></li>
            </ul>
          </nav>
          <nav aria-label="Help">
            <h2 className="ftr-h">Help</h2>
            <ul>
              <li><Link href="/pages/delivery">Delivery</Link></li>
              <li><Link href="/policies/returns">Returns</Link></li>
              <li><Link href="/pages/faq">FAQ</Link></li>
              <li><Link href="/pages/about">About us</Link></li>
            </ul>
          </nav>
          <nav aria-label="Legal">
            <h2 className="ftr-h">The small print</h2>
            <ul>
              <li><Link href="/policies/terms-of-sale">Terms of sale</Link></li>
              <li><Link href={brand.promotion.termsPath}>Dice-roll terms</Link></li>
              <li><Link href="/policies/privacy">Privacy</Link></li>
              <li><Link href="/policies/cookies">Cookies</Link></li>
              <li><CookieSettingsLink /></li>
            </ul>
          </nav>
          <p style={{ maxWidth: "40ch", opacity: 0.8 }}>
            {brand.name} is a trading name of {brand.legalEntity}, registered in England and Wales.
            {` ${brand.returnsDays}`}-day returns on unused items.
          </p>
        </div>
        <div className="wordmark" aria-hidden="true">{brand.name}</div>
      </div>
    </footer>
  );
}
