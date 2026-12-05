import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/money";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  return (
    <Link href={`/products/${product.handle}`} className="card">
      <div className="ph">
        <Image src={product.image.src} alt={product.image.alt} fill sizes="(max-width: 860px) 50vw, 33vw" priority={priority} style={{ objectFit: "cover" }} />
      </div>
      {product.image.aiMockup && <p className="ai-label">AI-generated mock-up image</p>}
      <div className="meta">
        <div>
          {product.tag && <span className="tag">{product.tag}</span>}
          <h3>{product.title}</h3>
          <small>{product.subtitle}</small>
        </div>
        <span className="price">{formatPrice(product.pricePence)}</span>
      </div>
    </Link>
  );
}
