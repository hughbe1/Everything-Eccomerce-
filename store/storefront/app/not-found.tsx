import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 640, textAlign: "center", display: "grid", gap: 18, justifyItems: "center" }}>
        <p className="eyebrow">Page not found</p>
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}>We couldn&rsquo;t find that page.</h1>
        <p className="muted">It may have moved, or the link may be mistyped.</p>
        <Link href="/shop" className="btn">
          Shop all products
        </Link>
      </div>
    </section>
  );
}
