// PLACEHOLDER: the product-page branch replaces this file.
import { notFound } from "next/navigation";
import { getProduct, listProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/money";

export async function generateStaticParams() {
  return (await listProducts()).map((p) => ({ handle: p.handle }));
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) notFound();
  return (
    <section className="page">
      <div className="wrap">
        <h1>{product.title}</h1>
        <p className="muted">{formatPrice(product.pricePence)} · product page coming soon</p>
      </div>
    </section>
  );
}
