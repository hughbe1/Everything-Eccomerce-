import { listProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export default async function Home() {
  const products = await listProducts();
  return (
    <section className="page">
      <div className="wrap">
        <p className="eyebrow">Shop</p>
        <h1 style={{ fontSize: "clamp(1.8rem, 3.6vw, 2.8rem)", margin: "10px 0 32px" }}>
          Three small things. One better night’s ritual.
        </h1>
        <div className="range">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}
