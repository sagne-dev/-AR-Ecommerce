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
      const cleanColor = color.toLowerCase().replace(/\s+/g, "-");
      const cleanSize = size.toLowerCase().replace(/\s+/g, "-");
      variants.push({
        id: `${slug}-${cleanColor}-${cleanSize}`,
        size,
        color,
        sku: `${slug.slice(0, 6).toUpperCase()}-${color.slice(0, 3).toUpperCase()}-${size.replace(/\s+/g, "").toUpperCase()}`,
        stockQuantity: outOfStockSizes.includes(size) ? 0 : 12,
      });
    }
  }
  return variants;
}

export const CATEGORIES: CategoryItem[] = [
  {
    slug: "clothing",
    name: "Clothing",
    description: "Tailored outerwear, knitwear, and everyday wardrobe essentials.",
    image: "/images/solene-blazer.jpg",
  },
  {
    slug: "smartphones",
    name: "Smartphones",
    description: "Flagship unlocked smartphones with OLED displays and pro optics.",
    image: "/images/smartphone-pro.svg",
  },
  {
    slug: "electronics",
    name: "Electronics",
    description: "Precision-engineered laptops, tablets, and portable workstations.",
    image: "/images/ultrabook-pro.svg",
  },
  {
    slug: "audio",
    name: "Audio",
    description: "Studio-grade wireless headphones and spatial acoustic gear.",
    image: "/images/studio-headphones.svg",
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Minimalist timepieces, leather goods, and everyday carry.",
    image: "/images/chronograph-watch.svg",
  },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-solene-blazer",
    slug: "solene-blazer",
    name: "Solene Linen Blazer",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "women",
    price: 12500,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Material: "55% Linen, 45% Organic Cotton",
      Fit: "Relaxed, structured silhouette",
      Care: "Dry clean or gentle cold wash",
      Origin: "Addis Studio Tailoring",
    },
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
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "solene-blazer",
      ["S", "M", "L", "XL"],
      ["Beige", "Brown", "Grey", "White"],
      ["XL"],
    ),
  },
  {
    id: "prod-charcoal-hoodie",
    slug: "charcoal-pullover-hoodie",
    name: "Charcoal Pullover Hoodie",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "men",
    price: 7800,
    compareAtPrice: 9200,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Material: "100% Organic Loopback Cotton (460gsm)",
      Fit: "Relaxed boxy fit with dropped shoulders",
      Care: "Machine wash cold inside out",
    },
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
    name: "Utility Cargo Jacket",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "men",
    price: 11400,
    compareAtPrice: 13500,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Material: "100% Combed Cotton Twill",
      Fit: "Regular tailored fit, true to size",
      Pockets: "Twin pleated chest pockets",
    },
    description:
      "Clean utility jacket crafted from crisp cotton twill. Designed with twin pleated chest pockets, concealed placket, and adjustable cuffs.",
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
      { name: "Sand", hex: "#C8B8A2" },
      { name: "Olive", hex: "#5A6351" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "cargo-jacket",
      ["S", "M", "L", "XL"],
      ["Sand", "Olive"],
    ),
  },
  {
    id: "prod-camel-overcoat",
    slug: "double-faced-camel-overcoat",
    name: "Double-Faced Camel Overcoat",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "women",
    price: 18900,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Material: "80% Virgin Wool, 20% Cashmere",
      Fit: "Longline tailored drape",
      Care: "Specialist dry clean only",
    },
    description:
      "Full-length double-faced wool overcoat with wide notched lapels and clean concealed horn buttons for effortless seasonal layering.",
    fit: "Longline tailored fit designed to layer over knitwear.",
    fabric: "80% Virgin Wool, 20% Cashmere",
    care: "Specialist dry clean only.",
    featured: false,
    images: [
      "/images/hero-camel-coat.jpg",
      "/images/black-overcoat.jpg",
    ],
    colors: [
      { name: "Camel", hex: "#B98B63" },
      { name: "Black", hex: "#18181B" },
    ],
    sizes: ["S", "M", "L"],
    variants: buildVariants(
      "double-faced-camel-overcoat",
      ["S", "M", "L"],
      ["Camel", "Black"],
    ),
  },
  {
    id: "prod-aether-phone-pro",
    slug: "aether-phone-16-pro",
    name: "Aether Phone 16 Pro",
    category: "smartphones",
    categoryLabel: "Smartphones",
    gender: "unisex",
    price: 94500,
    compareAtPrice: 102000,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Display: "6.3-inch 120Hz LTPO OLED",
      Camera: "48MP Triple Pro Optical System",
      Battery: "Up to 29 hours video playback",
      Connectivity: "5G, Wi-Fi 7, USB-C",
    },
    description:
      "Precision-milled titanium smartphone featuring a 120Hz ProMotion OLED display, flagship neural processor, and low-light triple camera array.",
    fit: "Unlocked dual-SIM (nano-SIM + eSIM) compatible with Ethiopian networks.",
    fabric: "Grade 5 Titanium & Ceramic Shield",
    care: "1-year local warranty included.",
    featured: true,
    images: ["/images/smartphone-pro.svg"],
    colors: [
      { name: "Obsidian", hex: "#18181B" },
      { name: "Natural Titanium", hex: "#A1A1AA" },
    ],
    sizes: ["128GB", "256GB", "512GB"],
    variants: buildVariants(
      "aether-phone-16-pro",
      ["128GB", "256GB", "512GB"],
      ["Obsidian", "Natural Titanium"],
    ),
  },
  {
    id: "prod-zenbook-studio-14",
    slug: "studio-ultrabook-14",
    name: "Studio Ultrabook 14",
    category: "electronics",
    categoryLabel: "Electronics",
    gender: "unisex",
    price: 128000,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Display: "14.2-inch 3K Liquid Retina",
      Memory: "16GB Unified RAM",
      Battery: "18 hours all-day battery",
      Weight: "1.35 kg anodized aluminum",
    },
    description:
      "Featherweight aluminum workstation engineered for creators and developers, pairing a color-accurate 3K display with silent thermal performance.",
    fit: "Includes USB-C 65W fast charger and braided cable.",
    fabric: "Recycled Anodized Aluminum",
    care: "2-year manufacturer hardware coverage.",
    featured: true,
    images: ["/images/ultrabook-pro.svg"],
    colors: [
      { name: "Space Black", hex: "#18181B" },
      { name: "Silver", hex: "#D4D4D8" },
    ],
    sizes: ["512GB SSD", "1TB SSD"],
    variants: buildVariants(
      "studio-ultrabook-14",
      ["512GB SSD", "1TB SSD"],
      ["Space Black", "Silver"],
    ),
  },
  {
    id: "prod-studio-anc-headphones",
    slug: "studio-anc-wireless-headphones",
    name: "Studio ANC Wireless Headphones",
    category: "audio",
    categoryLabel: "Audio",
    gender: "unisex",
    price: 19500,
    compareAtPrice: 22900,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Drivers: "40mm Custom Dynamic Neodymium",
      NoiseCancelling: "Hybrid Adaptive ANC (-42dB)",
      Battery: "40 hours with ANC active",
      Charging: "USB-C fast charge (10 min = 5 hrs)",
    },
    description:
      "Reference-grade wireless over-ear headphones with adaptive active noise cancellation, memory-foam lambskin earcups, and multipoint Bluetooth 5.4.",
    fit: "Adjustable brushed steel headband with foldable travel case.",
    fabric: "Anodized Aluminum & Soft Protein Leather",
    care: "Wipe earcups gently with a dry microfiber cloth.",
    featured: true,
    images: ["/images/studio-headphones.svg"],
    colors: [
      { name: "Matte Black", hex: "#18181B" },
      { name: "Warm Sand", hex: "#C8B8A2" },
    ],
    sizes: ["Standard"],
    variants: buildVariants(
      "studio-anc-wireless-headphones",
      ["Standard"],
      ["Matte Black", "Warm Sand"],
    ),
  },
  {
    id: "prod-minimalist-chronograph",
    slug: "minimalist-steel-chronograph",
    name: "Minimalist Steel Chronograph",
    category: "accessories",
    categoryLabel: "Accessories",
    gender: "unisex",
    price: 14200,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Case: "40mm 316L Brushed Stainless Steel",
      Crystal: "Scratch-resistant Sapphire",
      WaterResistance: "5 ATM (50 meters)",
      Strap: "Quick-release Italian Calfskin",
    },
    description:
      "Architectural 40mm dress watch with a matte ivory dial, sapphire crystal glass, and interchangeable vegetable-tanned leather strap.",
    fit: "Fits wrist sizes 150mm to 210mm.",
    fabric: "316L Stainless Steel & Leather",
    care: "Avoid prolonged submersion; condition leather strap periodically.",
    featured: false,
    images: ["/images/chronograph-watch.svg"],
    colors: [
      { name: "Black / Ivory", hex: "#18181B" },
      { name: "Espresso / Gold", hex: "#8B5A2B" },
    ],
    sizes: ["40mm"],
    variants: buildVariants(
      "minimalist-steel-chronograph",
      ["40mm"],
      ["Black / Ivory", "Espresso / Gold"],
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
  products?: Product[];
}

export function filterProducts(options: ProductFilterOptions): Product[] {
  const {
    category = "all",
    gender = "all",
    search = "",
    size = "",
    sort = "relevance",
    products = MOCK_PRODUCTS,
  } = options;

  const query = search.trim().toLowerCase();

  const filtered = products.filter((product) => {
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
