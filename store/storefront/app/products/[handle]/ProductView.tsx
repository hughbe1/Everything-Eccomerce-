// The route param is read inside <Suspense> (see page.tsx) so the shared App Shell stays reusable across links.
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { getProduct, type Product } from "@/lib/catalog";
import { ProductBuyBox, type AddonVariants } from "@/components/product/ProductBuyBox";
import { ProductAccordions, ProductSpecs } from "@/components/product/ProductDetails";
import { ProductJsonLd } from "@/components/product/ProductJsonLd";
import styles from "@/components/product/product.module.css";

export async function ProductView({ params }: { params: PageProps<"/products/[handle]">["params"] }) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) notFound();
  const addon = await addonVariants(product);

  return (
    <>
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
          {product.tag && <span className="tag">{product.tag}</span>}
          <h1>{product.title}</h1>
          <p className={styles.sub}>{product.subtitle}</p>
          {product.includes && (
            <ul className={styles.incl} aria-label="What’s included">
              {product.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          <ProductBuyBox product={product} addon={addon} />
          <ProductSpecs product={product} />
          <ProductAccordions product={product} />
        </div>
      </div>
    </>
  );
}

/** For the set only: the matching single pillowcase per colour and size, for the £29 add-on (D-024). */
async function addonVariants(product: Product): Promise<AddonVariants | undefined> {
  const offer = brand.offers.addonPillowcase;
  if (!offer.enabled || product.handle !== offer.setHandle) return undefined;
  const pillowcase = await getProduct(offer.pillowcaseHandle);
  if (!pillowcase) return undefined;
  return Object.fromEntries(
    pillowcase.variants.filter((v) => v.inStock).map((v) => [`${v.options["Colour"]}|${v.options["Pillow size"]}`, v.id]),
  );
}
