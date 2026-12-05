import Link from "next/link";
import { brand } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="cols">
          <ul>
            <li><Link href="/">Shop</Link></li>
            <li><Link href="/cart">Bag</Link></li>
          </ul>
          <p style={{ maxWidth: "46ch", opacity: 0.8 }}>
            {brand.name} is a trading name of {brand.legalEntity}, registered in England and Wales.
            {` ${brand.returnsDays}`}-day returns on unused items.
          </p>
        </div>
        <div className="wordmark" aria-hidden="true">{brand.name}</div>
      </div>
    </footer>
  );
}
