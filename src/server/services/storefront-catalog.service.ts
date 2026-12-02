import { unstable_cache } from "next/cache";
import {
  getFeaturedProducts,
  getProductBySlug,
  MOCK_PRODUCTS,
} from "@/features/products/data/mock-products";
import type {
  Product,
  ProductCategorySlug,
  ProductVariantOption,
} from "@/features/products/types";
import {
  getProductDetailBySlug,
  listProducts,
} from "@/server/services/product.service";

const COLOR_HEX_MAP: Record<string, string> = {
  beige: "#C8B8A2",
  brown: "#C98A55",
  grey: "#9E9E9E",
  white: "#F5F5F4",
  charcoal: "#4B4E53",
  camel: "#B98B63",
  sand: "#C8B8A2",
  olive: "#5A6351",
  black: "#18181B",
  obsidian: "#18181B",
  silver: "#D4D4D8",
};

function resolveColorHex(colorName: string): string {
  const key = colorName.trim().toLowerCase();
  return COLOR_HEX_MAP[key] ?? "#3F3F46";
}

export function mapApiProductToStorefrontProduct(item: {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAtPrice?: string | null;
  gender?: string | null;
  tryOnSupported?: boolean;
  specifications?: Record<string, string>;
  category: { id: string; name: string; slug: string };
  variants?: Array<{
    id: string;
    size: string | null;
    color: string | null;
    sku: string;
    stockQuantity: number;
  }>;
  assets: Array<{
    id: string;
    type: string;
    url: string;
    isPrimary: boolean;
  }>;
}): Product {
  const specs = item.specifications ?? {};
  const mappedVariants: ProductVariantOption[] = (item.variants ?? []).map(
    (variant) => ({
      id: variant.id,
      size: variant.size ?? "Standard",
      color: variant.color ?? "Default",
      sku: variant.sku,
      stockQuantity: variant.stockQuantity,
    }),
  );

  const uniqueColors = Array.from(
    new Set(mappedVariants.map((v) => v.color).filter(Boolean)),
  );
  const uniqueSizes = Array.from(
    new Set(mappedVariants.map((v) => v.size).filter(Boolean)),
  );

  const images =
    item.assets.length > 0
      ? item.assets.map((asset) => asset.url)
      : ["/images/solene-blazer.jpg"];

  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    category: item.category.slug as ProductCategorySlug,
    categoryLabel: item.category.name,
    gender:
      item.gender === "women" || item.gender === "men" ? item.gender : "unisex",
    price: Number(item.price),
    compareAtPrice: item.compareAtPrice
      ? Number(item.compareAtPrice)
      : undefined,
    currency: "ETB",
    tryOnSupported: item.tryOnSupported ?? true,
    specifications: specs,
    description: item.description,
    fit: specs.Fit ?? "Standard studio fit.",
    fabric: specs.Material ?? "Curated premium materials.",
    care: specs.Care ?? "Follow product care instructions.",
    featured: true,
    images,
    colors:
      uniqueColors.length > 0
        ? uniqueColors.map((name) => ({ name, hex: resolveColorHex(name) }))
        : [{ name: "Default", hex: "#18181B" }],
    sizes: uniqueSizes.length > 0 ? uniqueSizes : ["Standard"],
    variants: mappedVariants,
  };
}

const getCachedDbProducts = unstable_cache(
  async () => {
    const result = await listProducts({ limit: "200", page: "1" });
    return result.data.map(mapApiProductToStorefrontProduct);
  },
  ["storefront-products-all"],
  { revalidate: 60, tags: ["catalog"] },
);

const getCachedDbFeaturedProducts = unstable_cache(
  async () => {
    const result = await listProducts({ limit: "8", page: "1" });
    return result.data.map(mapApiProductToStorefrontProduct);
  },
  ["storefront-products-featured"],
  { revalidate: 60, tags: ["catalog"] },
);

const getCachedDbProductBySlug = unstable_cache(
  async (slug: string) => {
    const result = await getProductDetailBySlug(slug);
    return mapApiProductToStorefrontProduct(result.data);
  },
  ["storefront-product-by-slug"],
  { revalidate: 60, tags: ["catalog"] },
);

export async function loadStorefrontProducts(): Promise<{
  source: "database" | "mock";
  products: Product[];
}> {
  if (!process.env.DATABASE_URL) {
    return { source: "mock", products: MOCK_PRODUCTS };
  }

  try {
    const products = await getCachedDbProducts();
    return {
      source: "database",
      products,
    };
  } catch {
    return { source: "mock", products: MOCK_PRODUCTS };
  }
}

export async function loadStorefrontFeaturedProducts(): Promise<{
  source: "database" | "mock";
  products: Product[];
}> {
  if (!process.env.DATABASE_URL) {
    return { source: "mock", products: getFeaturedProducts() };
  }

  try {
    const products = await getCachedDbFeaturedProducts();
    return {
      source: "database",
      products,
    };
  } catch {
    return { source: "mock", products: getFeaturedProducts() };
  }
}

export async function loadStorefrontProductBySlug(
  slug: string,
): Promise<{ source: "database" | "mock"; product: Product | null }> {
  if (!process.env.DATABASE_URL) {
    return { source: "mock", product: getProductBySlug(slug) ?? null };
  }

  try {
    const product = await getCachedDbProductBySlug(slug);
    return {
      source: "database",
      product,
    };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "statusCode" in error &&
      (error as { statusCode?: number }).statusCode === 404
    ) {
      return { source: "database", product: null };
    }
    return { source: "mock", product: getProductBySlug(slug) ?? null };
  }
}
