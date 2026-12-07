import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProduct, listProducts } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";
import styles from "@/components/product/product.module.css";
import { ProductView } from "./ProductView";

export async function generateStaticParams() {
  const handles = (await listProducts()).map((p) => ({ handle: p.handle }));
  // Cache Components needs at least one param; without a backend (CI) this placeholder renders the 404 page.
  return handles.length ? handles : [{ handle: "silk-sleep-set" }];
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  // Not-found here, before the body streams, so unknown handles get a real 404 status.
  if (!product) notFound();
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

export default function ProductPage({ params }: PageProps<"/products/[handle]">) {
  return (
    <div className="wrap">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductView params={params} />
      </Suspense>
    </div>
  );
}

// Same layout as the real page so nothing jumps when it streams in.
function ProductSkeleton() {
  return (
    <div aria-busy="true">
      <div className={styles.crumbs}>&nbsp;</div>
      <div className={styles.pdp}>
        <div className={styles.gallery}>
          <div className={styles.mainPh} />
        </div>
        <div className={styles.buy}>
          <div className={styles.skelLine} />
          <div className={styles.skelLine} style={{ width: "60%" }} />
        </div>
      </div>
    </div>
  );
}
