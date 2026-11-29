import type {
  CategoryItem,
  Product,
  ProductCategorySlug,
  ProductVariantOption,
} from "@/features/products/types";

function buildVariants(
  slug: string,
  sizes: string[],
  colors: string[],
  outOfStockSizes: string[] = [],
): ProductVariantOption[] {
  const variants: ProductVariantOption[] = [];
  for (const color of colors) {
    for (const size of sizes) {
      variants.push({
        id: `${slug}-${color.toLowerCase().replace(/\s+/g, "-")}-${size.toLowerCase()}`,
        size,
        color,
        sku: `${slug.slice(0, 4).toUpperCase()}-${color.slice(0, 3).toUpperCase()}-${size}`,
        stockQuantity: outOfStockSizes.includes(size) ? 0 : 12,
      });
    }
  }
  return variants;
}

export const CATEGORIES: CategoryItem[] = [
  {
    slug: "jackets",
    name: "Jackets",
    description: "Structured utility and bomber silhouettes for everyday layering.",
    image: "/images/cargo-jacket.jpg",
  },
  {
    slug: "sweaters",
    name: "Sweaters",
    description: "Fine-gauge knitwear and relaxed polos in breathable cotton.",
    image: "/images/cream-polo.jpg",
  },
  {
    slug: "hoodies",
    name: "Hoodies",
    description: "Heavyweight brushed fleece with garment-dyed finishes.",
    image: "/images/charcoal-hoodie.jpg",
  },
  {
    slug: "overcoats",
    name: "Overcoats",
    description: "Double-faced wool coats tailored for warmth and drape.",
    image: "/images/black-overcoat.jpg",
  },
  {
    slug: "blazers",
    name: "Blazers",
    description: "Relaxed linen-cotton tailoring with clean architectural lines.",
    image: "/images/solene-blazer.jpg",
  },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-solene-blazer",
    slug: "solene-blazer",
    name: "Solene Blazer",
    category: "blazers",
    categoryLabel: "Blazers",
    gender: "women",
    price: 199.0,
    currency: "USD",
    description:
      "Tailored with subtle precision, the Solene Blazer is a modern wardrobe essential. Cut from a breathable linen-cotton blend, its relaxed structure and neutral tone make it an effortlessly versatile layer.",
    fit: "Relaxed, structured silhouette; model is 5'8\" and wears size S.",
    fabric: "55% Linen, 45% Organic Cotton",
    care: "Dry clean recommended or gentle machine wash cold, line dry to preserve shape.",
    featured: true,
    images: [
      "/images/solene-blazer.jpg",
      "/images/hero-camel-coat.jpg",
      "/images/cream-polo.jpg",
    ],
    colors: [
      { name: "Beige", hex: "#C8B8A2" },
      { name: "Brown", hex: "#C98A55" },
      { name: "Grey", hex: "#9E9E9E" },
      { name: "White", hex: "#F5F5F4" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    variants: buildVariants(
      "solene-blazer",
      ["S", "M", "L", "XL", "XXL"],
      ["Beige", "Brown", "Grey", "White"],
      ["XL", "XXL"],
    ),
  },
  {
    id: "prod-charcoal-hoodie",
    slug: "charcoal-pullover-hoodie",
    name: "Charcoal Pullover Hoodie",
    category: "hoodies",
    categoryLabel: "Hoodies",
    gender: "men",
    price: 120.0,
    compareAtPrice: 155.0,
    currency: "USD",
    description:
      "Heavyweight 460gsm organic cotton fleece washed for a lived-in charcoal patina. Finished with double-lined hood construction and tonal chest embroidery.",
    fit: "Relaxed boxy fit with dropped shoulders.",
    fabric: "100% Organic Loopback Cotton",
    care: "Machine wash cold inside out. Lay flat to dry.",
    featured: true,
    images: [
      "/images/charcoal-hoodie.jpg",
      "/images/bomber-jacket.jpg",
      "/images/black-overcoat.jpg",
    ],
    colors: [
      { name: "Charcoal", hex: "#4B4E53" },
      { name: "Camel", hex: "#A8683C" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "charcoal-pullover-hoodie",
      ["S", "M", "L", "XL"],
      ["Charcoal", "Camel"],
    ),
  },
  {
    id: "prod-cargo-jacket",
    slug: "cargo-jacket",
    name: "Cargo Jacket",
    category: "jackets",
    categoryLabel: "Jackets",
    gender: "men",
    price: 185.0,
    compareAtPrice: 225.0,
    currency: "USD",
    description:
      "Clean utility jacket crafted from crisp Japanese cotton twill. Designed with twin pleated chest pockets, concealed placket, and adjustable cuffs.",
    fit: "Regular tailored fit, true to size.",
    fabric: "100% Combed Cotton Twill",
    care: "Machine wash cold, gentle cycle. Warm iron if needed.",
    featured: true,
    images: [
      "/images/cargo-jacket.jpg",
      "/images/camel-overshirt.jpg",
      "/images/cream-polo.jpg",
    ],
    colors: [
      { name: "Sand", hex: "#D8C8AE" },
      { name: "Black", hex: "#18181B" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "cargo-jacket",
      ["S", "M", "L", "XL"],
      ["Sand", "Black"],
    ),
  },
  {
    id: "prod-brown-bomber",
    slug: "brown-classic-bomber-jacket",
    name: "Brown Classic Bomber Jacket",
    category: "jackets",
    categoryLabel: "Jackets",
    gender: "men",
    price: 200.0,
    compareAtPrice: 245.0,
    currency: "USD",
    description:
      "Structured espresso wool-blend bomber with two-way matte metal zip, architectural collar, and lightly insulated cupro lining for transitional weather.",
    fit: "Slightly cropped modern fit.",
    fabric: "70% Virgin Wool, 30% Recycled Polyamide",
    care: "Professional dry clean only.",
    featured: true,
    images: [
      "/images/bomber-jacket.jpg",
      "/images/camel-overshirt.jpg",
      "/images/black-overcoat.jpg",
    ],
    colors: [
      { name: "Espresso", hex: "#4A3731" },
      { name: "Camel", hex: "#9E623B" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "brown-classic-bomber-jacket",
      ["S", "M", "L", "XL"],
      ["Espresso", "Camel"],
    ),
  },
  {
    id: "prod-cream-polo",
    slug: "cream-long-sleeve-polo-shirt",
    name: "Cream Long Sleeve Polo Shirt",
    category: "sweaters",
    categoryLabel: "Sweaters",
    gender: "men",
    price: 145.0,
    compareAtPrice: 175.0,
    currency: "USD",
    description:
      "Soft fine-knit long sleeve polo crafted from mercerized organic cotton. Designed with an open johnny collar and ribbed hem for effortless drape.",
    fit: "Relaxed drape; size down for a closer fit.",
    fabric: "100% Mercerized Organic Cotton",
    care: "Hand wash cold or delicate cycle. Dry flat.",
    featured: true,
    images: [
      "/images/cream-polo.jpg",
      "/images/solene-blazer.jpg",
      "/images/cargo-jacket.jpg",
    ],
    colors: [
      { name: "Cream", hex: "#EFECE4" },
      { name: "Stone", hex: "#C7C7C3" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "cream-long-sleeve-polo-shirt",
      ["S", "M", "L", "XL"],
      ["Cream", "Stone"],
    ),
  },
  {
    id: "prod-taupe-overshirt",
    slug: "taupe-brushed-overshirt",
    name: "Taupe Brushed Overshirt",
    category: "jackets",
    categoryLabel: "Jackets",
    gender: "unisex",
    price: 165.0,
    currency: "USD",
    description:
      "Midweight brushed wool-flannel overshirt with tonal horn buttons and twin patch pockets. Ideal as an outer layer or mid-layer beneath an overcoat.",
    fit: "Relaxed straight cut.",
    fabric: "65% Recycled Wool, 35% Viscose",
    care: "Dry clean only.",
    featured: false,
    images: [
      "/images/camel-overshirt.jpg",
      "/images/cargo-jacket.jpg",
      "/images/bomber-jacket.jpg",
    ],
    colors: [
      { name: "Taupe", hex: "#8B7463" },
      { name: "Sand", hex: "#D6C7B2" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "taupe-brushed-overshirt",
      ["S", "M", "L", "XL"],
      ["Taupe", "Sand"],
    ),
  },
  {
    id: "prod-black-overcoat",
    slug: "tailored-wool-overcoat",
    name: "Tailored Wool Overcoat",
    category: "overcoats",
    categoryLabel: "Overcoats",
    gender: "men",
    price: 320.0,
    currency: "USD",
    description:
      "Full-length single-breasted overcoat in brushed Italian wool. Features clean notch lapels, concealed horn button closure, and internal welt pocket.",
    fit: "Tailored over-layering fit.",
    fabric: "85% Virgin Wool, 15% Cashmere",
    care: "Specialist dry clean only.",
    featured: true,
    images: [
      "/images/black-overcoat.jpg",
      "/images/hero-camel-coat.jpg",
      "/images/bomber-jacket.jpg",
    ],
    colors: [
      { name: "Black", hex: "#18181B" },
      { name: "Camel", hex: "#B87A4B" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "tailored-wool-overcoat",
      ["S", "M", "L", "XL"],
      ["Black", "Camel"],
    ),
  },
  {
    id: "prod-atelier-camel-coat",
    slug: "atelier-camel-overcoat",
    name: "Atelier Camel Overcoat",
    category: "overcoats",
    categoryLabel: "Overcoats",
    gender: "women",
    price: 340.0,
    currency: "USD",
    description:
      "Signature double-faced camel coat from our seasonal capsule. Designed with wide architectural lapels, clean welt pockets, and unlined hand-finished seams.",
    fit: "Relaxed tailored drape; model wears size S.",
    fabric: "90% Double-Faced Wool, 10% Cashmere",
    care: "Professional dry clean only.",
    featured: true,
    images: [
      "/images/hero-camel-coat.jpg",
      "/images/solene-blazer.jpg",
      "/images/black-overcoat.jpg",
    ],
    colors: [
      { name: "Camel", hex: "#B87A4B" },
      { name: "Black", hex: "#18181B" },
    ],
    sizes: ["XS", "S", "M", "L"],
    variants: buildVariants(
      "atelier-camel-overcoat",
      ["XS", "S", "M", "L"],
      ["Camel", "Black"],
    ),
  },
];

export function getFeaturedProducts(): Product[] {
  return MOCK_PRODUCTS.filter((product) => product.featured);
}

export function getProductBySlug(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((product) => product.slug === slug);
}

export interface ProductFilterOptions {
  category?: ProductCategorySlug | "all";
  gender?: "women" | "men" | "all";
  search?: string;
  size?: string;
  sort?: "relevance" | "price-asc" | "price-desc";
}

export function filterProducts(options: ProductFilterOptions): Product[] {
  const {
    category = "all",
    gender = "all",
    search = "",
    size = "",
    sort = "relevance",
  } = options;

  const query = search.trim().toLowerCase();

  const filtered = MOCK_PRODUCTS.filter((product) => {
    if (category !== "all" && product.category !== category) {
      return false;
    }
    if (gender !== "all" && product.gender !== gender && product.gender !== "unisex") {
      return false;
    }
    if (size && !product.sizes.includes(size)) {
      return false;
    }
    if (
      query &&
      !product.name.toLowerCase().includes(query) &&
      !product.categoryLabel.toLowerCase().includes(query) &&
      !product.description.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });

  if (sort === "price-asc") {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (sort === "price-desc") {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  return filtered;
}
