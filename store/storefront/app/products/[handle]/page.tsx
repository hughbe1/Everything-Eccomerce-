import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, listProducts } from "@/lib/catalog";
import { ProductBuyBox } from "@/components/product/ProductBuyBox";
import { ProductAccordions, ProductSpecs } from "@/components/product/ProductDetails";
import { ProductJsonLd, siteUrl } from "@/components/product/ProductJsonLd";
import styles from "@/components/product/product.module.css";

export async function generateStaticParams() {
  return (await listProducts()).map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return {};
  const image = siteUrl(product.image.src);
  return {
    title: product.title,
    description: product.description,
    alternates: { canonical: siteUrl(`/products/${product.handle}`) },
    openGraph: {
      type: "website",
      title: product.title,
      description: product.description,
      images: image.startsWith("http") ? [{ url: image, alt: product.image.alt }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) notFound();

  return (
    <div className="wrap">
      <ProductJsonLd product={product} />
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <Link href="/">Shop</Link> / <span aria-current="page">{product.title}</span>
      </nav>
      <div className={styles.pdp}>
        <div className={styles.gallery}>
          <div className={styles.mainPh}>
            <Image
              src={product.image.src}
              alt={product.image.alt}
              fill
              sizes="(max-width: 900px) 100vw, 55vw"
              preload
              style={{ objectFit: "cover" }}
            />
          </div>
          {product.image.aiMockup && <p className="ai-label">AI-generated mock-up image</p>}
        </div>

        <div className={styles.buy}>
          <h1>{product.title}</h1>
          <p className={styles.sub}>{product.subtitle}</p>
          {product.includes && (
            <ul className={styles.incl} aria-label="What’s included">
              {product.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          <ProductBuyBox product={product} />
          <ProductSpecs product={product} />
          <ProductAccordions product={product} />
        </div>
      </div>
    </div>
  );
}
