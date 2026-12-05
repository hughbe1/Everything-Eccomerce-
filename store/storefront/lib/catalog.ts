// Mock catalog until the Medusa backend (agent A1) exists. Shapes loosely follow Medusa's
// product → options → variants model so the swap is a change to this file only.
// Prices: integer pence, from stores/sleep/products.md (2026-12-04). Specs are planned and
// get verified when samples arrive.

export type ProductOption = { title: string; values: string[]; help?: string };

export type Variant = {
  id: string;
  title: string;
  options: Record<string, string>;
  pricePence: number;
};

export type Product = {
  id: string;
  handle: string;
  title: string;
  subtitle: string;
  description: string;
  tag?: string;
  image: { src: string; alt: string; aiMockup: boolean };
  pricePence: number;
  options: ProductOption[];
  variants: Variant[];
  includes?: string[];
  specs: { label: string; value: string }[];
};

const COLOURS: ProductOption = {
  title: "Colour",
  values: ["Champagne", "Midnight"],
  help: "Mist and Oat arrive later.",
};
const SIZES: ProductOption = {
  title: "Pillow size",
  values: ["Standard", "King"],
  help: "Standard fits pillows up to 75 cm long (50 × 75 cm); King up to 90 cm (50 × 90 cm).",
};

function variantsFor(handle: string, options: ProductOption[], pricePence: number): Variant[] {
  const combos = options.reduce<Record<string, string>[]>(
    (acc, opt) => acc.flatMap((c) => opt.values.map((v) => ({ ...c, [opt.title]: v }))),
    [{}],
  );
  return combos.map((options) => {
    const title = Object.values(options).join(" / ");
    return {
      id: `${handle}--${Object.values(options).join("-").toLowerCase()}`,
      title,
      options,
      pricePence,
    };
  });
}

const SILK_SPECS = [
  { label: "Momme", value: "22" },
  { label: "Grade", value: "6A mulberry silk" },
  { label: "Fabric", value: "100% mulberry silk, both sides" },
  { label: "Care", value: "Machine wash 30° in the pouch" },
];

const products: Product[] = [
  {
    id: "prod_silk_sleep_set",
    handle: "silk-sleep-set",
    title: "The Silk Sleep Set",
    subtitle: "Pillowcase, eye mask, pouch, gift box",
    description:
      "A 22 momme mulberry silk pillowcase and contoured eye mask, in a silk pouch and midnight gift box.",
    tag: "Most chosen",
    image: { src: "/img/set.jpg", alt: "The Silk Sleep Set in its midnight gift box", aiMockup: true },
    pricePence: 5900,
    options: [COLOURS, SIZES],
    variants: variantsFor("silk-sleep-set", [COLOURS, SIZES], 5900),
    includes: [
      "Mulberry silk pillowcase, 22 momme",
      "Contoured silk eye mask",
      "Silk travel pouch and midnight gift box",
    ],
    specs: SILK_SPECS,
  },
  {
    id: "prod_silk_pillowcase",
    handle: "silk-pillowcase",
    title: "Silk Pillowcase",
    subtitle: "22 momme · 2 colours at launch",
    description: "A 22 momme, grade 6A mulberry silk pillowcase with a hidden zip.",
    image: { src: "/img/pillowcase.jpg", alt: "Silk pillowcase on a made bed", aiMockup: true },
    pricePence: 3900,
    options: [COLOURS, SIZES],
    variants: variantsFor("silk-pillowcase", [COLOURS, SIZES], 3900),
    specs: SILK_SPECS,
  },
  {
    id: "prod_contoured_eye_mask",
    handle: "contoured-eye-mask",
    title: "Contoured Eye Mask",
    subtitle: "19 momme · soft band",
    description: "A contoured 19 momme silk eye mask that keeps the dark in without pressing on your eyes.",
    image: { src: "/img/mask.jpg", alt: "Contoured silk eye mask", aiMockup: true },
    pricePence: 2400,
    options: [COLOURS],
    variants: variantsFor("contoured-eye-mask", [COLOURS], 2400),
    specs: [
      { label: "Momme", value: "19" },
      { label: "Grade", value: "6A mulberry silk" },
      { label: "Care", value: "Hand wash cool" },
    ],
  },
];

export async function listProducts(): Promise<Product[]> {
  return products;
}

export async function getProduct(handle: string): Promise<Product | undefined> {
  return products.find((p) => p.handle === handle);
}

export function getVariant(variantId: string): { product: Product; variant: Variant } | undefined {
  for (const product of products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) return { product, variant };
  }
  return undefined;
}
