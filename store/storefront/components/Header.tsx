"use client";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/products/silk-sleep-set", label: "The Silk Set" },
  { href: "/#materials", label: "Our silk" },
  { href: "/pages/faq", label: "FAQ" },
];

export function Header() {
  const { count } = useCart();
  return (
    <>
      <div className="ann">{brand.announcement}</div>
      <header className="hdr">
        <div className="wrap">
          <nav className="nav" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
          </nav>
          <details className="menu">
            <summary aria-label="Menu">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 7h18M3 12h18M3 17h18" />
              </svg>
            </summary>
            <nav aria-label="Main (mobile)">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href}>
                  {n.label}
                </Link>
              ))}
            </nav>
          </details>
          <Link href="/" className="logo" aria-label={`${brand.name} home`}>
            {brand.name}
          </Link>
          <div className="icons">
            <Link href="/cart" aria-label={`Bag, ${count} item${count === 1 ? "" : "s"}`}>
              Bag ({count})
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
