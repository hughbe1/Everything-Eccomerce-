// Catalogue from the Medusa Store API (sales channel `sleep`, chosen by the publishable key).
// Results are cached with `use cache` so pages prerender; prices are re-read by Medusa at add-to-bag and checkout,
// so a cached price can never be charged. Integer pence everywhere in the storefront.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { medusa, medusaConfigured, toPence } from "@/lib/medusa";

export type ProductOption = { title: string; values: string[]; help?: string };

export type Variant = {
  id: string;
  title: string;
  sku: string | null;
  options: Record<string, string>;
  pricePence: number;
  /** false when Medusa manages stock and none is left (and backorders are off). */
  inStock: boolean;
};

export type ProductImage = { src: string; alt: string; aiMockup: boolean };

export type Product = {
  id: string;
  handle: string;
  title: string;
  subtitle: string;
  description: string;
  /** product.metadata.badge, e.g. "Most chosen" (D-027). */
  tag?: string;
  image: ProductImage;
  /** Lowest variant price, for cards and "from" prices. */
  pricePence: number;
  options: ProductOption[];
  variants: Variant[];
  includes?: string[];
  specs: { label: string; value: string }[];
  material: string | null;
};

// Help text per option title. Product data, not brand tokens.
const OPTION_HELP: Record<string, string> = {
  "Pillow size": "Standard fits pillows up to 75 cm long (50 × 75 cm); King up to 90 cm (50 × 90 cm).",
};

// Medusa has no product photos yet (backend notes §4), so the prototype's labelled AI mock-ups stand in.
const MOCKUP_IMAGES: Record<string, Omit<ProductImage, "aiMockup">> = {
  "silk-sleep-set": { src: "/img/set.jpg", alt: "The Silk Sleep Set in its midnight gift box" },
  "silk-pillowcase": { src: "/img/pillowcase.jpg", alt: "Silk pillowcase on a made bed" },
  "silk-pillowcase-pair": { src: "/img/pillowcase.jpg", alt: "Silk pillowcase on a made bed (the Pair is two of these)" },
  "contoured-eye-mask": { src: "/img/mask.jpg", alt: "Contoured silk eye mask" },
};
const DEFAULT_IMAGE = { src: "/img/silk.jpg", alt: "Close-up of mulberry silk (product photo coming soon)" };

// Order on the shop page: hero product first.
const ORDER = ["silk-sleep-set", "silk-pillowcase", "silk-pillowcase-pair", "contoured-eye-mask", "silk-scrunchies"];

type MedusaVariant = {
  id: string;
  title: string;
  sku: string | null;
  manage_inventory: boolean;
  allow_backorder: boolean;
  inventory_quantity?: number | null;
  options: { value: string; option?: { title: string } | null }[];
  calculated_price?: { calculated_amount: number | null } | null;
};
type MedusaProduct = {
  id: string;
  handle: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  material: string | null;
  thumbnail: string | null;
  images: { url: string }[] | null;
  metadata: Record<string, unknown> | null;
  options: { title: string; values: { value: string }[] }[];
  variants: MedusaVariant[];
};

const FIELDS = [
  "id",
  "handle",
  "title",
  "subtitle",
  "description",
  "material",
  "thumbnail",
  "metadata",
  "*images",
  "*options",
  "*options.values",
  "*variants",
  "*variants.options",
  "*variants.options.option",
  "*variants.calculated_price",
  "+variants.inventory_quantity",
].join(",");

const COLOUR_ORDER = ["Champagne", "Midnight", "Mist", "Oat", "Standard", "King"];
const byKnownOrder = (a: string, b: string) => {
  const ia = COLOUR_ORDER.indexOf(a);
  const ib = COLOUR_ORDER.indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
};

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v : undefined;
}

function toProduct(p: MedusaProduct): Product {
  const md = p.metadata ?? {};
  const options: ProductOption[] = p.options.map((o) => ({
    title: o.title,
    values: o.values.map((v) => v.value).sort(byKnownOrder),
    help: OPTION_HELP[o.title],
  }));
  const variants: Variant[] = p.variants
    .map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      options: Object.fromEntries(v.options.map((o) => [o.option?.title ?? "", o.value])),
      pricePence: toPence(v.calculated_price?.calculated_amount),
      inStock: !v.manage_inventory || v.allow_backorder || (v.inventory_quantity ?? 0) > 0,
    }))
    .filter((v) => v.pricePence > 0)
    .sort((a, b) => {
      for (const o of options) {
        const d = byKnownOrder(a.options[o.title], b.options[o.title]);
        if (d) return d;
      }
      return 0;
    });

  const remote = p.images?.[0]?.url ?? p.thumbnail;
  const image: ProductImage = remote
    ? { src: remote, alt: p.title, aiMockup: false }
    : { ...(MOCKUP_IMAGES[p.handle] ?? DEFAULT_IMAGE), aiMockup: true };

  const specs = [
    { label: "Momme", value: str(md.momme) },
    { label: "Grade", value: str(md.grade) },
    { label: "Fabric", value: p.material ?? undefined },
    { label: "Care", value: str(md.care) },
  ].filter((s): s is { label: string; value: string } => Boolean(s.value));

  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    subtitle: p.subtitle ?? "",
    description: p.description ?? "",
    tag: str(md.badge),
    image,
    pricePence: variants.length ? Math.min(...variants.map((v) => v.pricePence)) : 0,
    options,
    variants,
    includes: Array.isArray(md.includes) ? md.includes.filter((x): x is string => typeof x === "string") : undefined,
    specs,
    material: p.material,
  };
}

export type Region = { id: string; countries: string[] };

/** The single "United Kingdom" region (GB, Jersey, Guernsey, Isle of Man; D-026). */
export async function getRegion(): Promise<Region> {
  "use cache";
  cacheLife("hours");
  cacheTag("region");
  const { regions } = await medusa<{ regions: { id: string; currency_code: string; countries: { iso_2: string }[] }[] }>(
    "/store/regions",
    { query: { fields: "id,currency_code,*countries" } },
  );
  const region = regions.find((r) => r.currency_code === "gbp") ?? regions[0];
  if (!region) throw new Error("Medusa has no region. Run the backend seed.");
  return { id: region.id, countries: region.countries.map((c) => c.iso_2) };
}

export async function listProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  if (!medusaConfigured()) {
    // CI and fresh checkouts build without a backend: render an empty shop rather than failing the build.
    console.warn("[catalog] MEDUSA_BACKEND_URL / MEDUSA_PUBLISHABLE_KEY not set: the shop is empty.");
    return [];
  }
  const region = await getRegion();
  const { products } = await medusa<{ products: MedusaProduct[] }>("/store/products", {
    query: { region_id: region.id, fields: FIELDS, limit: "100" },
  });
  return products
    .map(toProduct)
    .filter((p) => p.variants.length > 0)
    .sort((a, b) => {
      const ia = ORDER.indexOf(a.handle);
      const ib = ORDER.indexOf(b.handle);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
}

export async function getProduct(handle: string): Promise<Product | undefined> {
  return (await listProducts()).find((p) => p.handle === handle);
}
