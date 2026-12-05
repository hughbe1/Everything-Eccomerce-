"use client";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";

export function Header() {
  const { count } = useCart();
  return (
    <>
      <div className="ann">{brand.announcement}</div>
      <header className="hdr">
        <div className="wrap">
          <nav className="nav" aria-label="Main">
            <Link href="/">Shop</Link>
            <Link href="/products/silk-sleep-set">The Silk Set</Link>
          </nav>
          <Link href="/" className="logo">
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
