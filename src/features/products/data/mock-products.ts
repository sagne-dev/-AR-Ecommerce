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

// Converted from official USD MSRP at NBE indicative rate (1 USD = 161.50 ETB)
export const CATEGORIES: CategoryItem[] = [
  {
    slug: "clothing",
    name: "Clothing",
    description: "Everlane & Uniqlo tailored blazers, hoodies, jackets, and coats.",
    image: "/images/solene-blazer.jpg",
  },
  {
    slug: "smartphones",
    name: "Smartphones",
    description: "Apple iPhone 16 Pro & Samsung Galaxy S24 Ultra unlocked flagships.",
    image: "/images/iphone-16-pro.jpg",
  },
  {
    slug: "electronics",
    name: "Electronics",
    description: "Apple MacBook Air 13-inch (M3) ultraportable workstations.",
    image: "/images/macbook-air-m3.jpg",
  },
  {
    slug: "audio",
    name: "Audio",
    description: "Sony WH-1000XM5 & Apple AirPods Pro 2 active noise cancelling audio.",
    image: "/images/sony-wh1000xm5.jpg",
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Apple Watch Series 10 GPS wearables and everyday essentials.",
    image: "/images/apple-watch-s10.jpg",
  },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-everlane-dream-blazer",
    slug: "everlane-dream-blazer",
    name: "Everlane The Dream Blazer",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "women",
    price: 27132.0,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Brand: "Everlane",
      MSRP: "$168.00 USD (1 USD = 161.50 ETB)",
      Material: "58% Organic Cotton, 38% Modal, 4% Elastane",
      Fit: "Relaxed tailored drape",
      Care: "Machine wash cold, lay flat to dry",
    },
    description:
      "Tailored from a double-knit cotton-modal blend that feels as soft as a sweatshirt while holding the clean lines of a structured blazer.",
    fit: "Relaxed, structured silhouette; true to size.",
    fabric: "58% Organic Cotton, 38% Modal, 4% Elastane",
    care: "Machine wash cold, gentle cycle; lay flat to dry.",
    featured: true,
    images: [
      "/images/solene-blazer.jpg",
      "/images/hero-camel-coat.jpg",
      "/images/cream-polo.jpg",
    ],
    colors: [
      { name: "Beige", hex: "#C8B8A2" },
      { name: "Camel", hex: "#C98A55" },
      { name: "Grey", hex: "#9E9E9E" },
      { name: "Black", hex: "#18181B" },
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: buildVariants(
      "everlane-dream-blazer",
      ["S", "M", "L", "XL"],
      ["Beige", "Camel", "Grey", "Black"],
      ["XL"],
    ),
  },
  {
    id: "prod-uniqlo-sweat-hoodie",
    slug: "uniqlo-sweat-pullover-hoodie",
    name: "Uniqlo Sweat Pullover Hoodie",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "men",
    price: 8058.85,
    compareAtPrice: 9690.0,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Brand: "Uniqlo",
      MSRP: "$49.90 USD (1 USD = 161.50 ETB)",
      Material: "100% Heavyweight French Terry Cotton",
      Fit: "Modern relaxed boxy fit",
      Care: "Machine wash cold inside out",
    },
    description:
      "LifeWear heavyweight cotton fleece pullover hoodie with a structured double-layer hood, clean kangaroo pocket, and ribbed cuffs.",
    fit: "Relaxed everyday fit.",
    fabric: "100% Cotton French Terry",
    care: "Machine wash cold inside out. Line dry.",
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
      "uniqlo-sweat-pullover-hoodie",
      ["S", "M", "L", "XL"],
      ["Charcoal", "Camel"],
    ),
  },
  {
    id: "prod-everlane-utility-jacket",
    slug: "everlane-utility-cotton-jacket",
    name: "Everlane Utility Cotton Jacket",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "men",
    price: 19057.0,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Brand: "Everlane",
      MSRP: "$118.00 USD (1 USD = 161.50 ETB)",
      Material: "100% Organic Cotton Twill",
      Fit: "Regular tailored utility fit",
      Pockets: "Twin chest flap pockets & side welt pockets",
    },
    description:
      "Clean chore-inspired utility jacket crafted from crisp organic cotton twill with concealed button placket and adjustable cuffs.",
    fit: "Regular tailored fit, true to size.",
    fabric: "100% Organic Cotton Twill",
    care: "Machine wash cold, gentle cycle.",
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
      "everlane-utility-cotton-jacket",
      ["S", "M", "L", "XL"],
      ["Sand", "Olive"],
    ),
  },
  {
    id: "prod-uniqlo-trench-coat",
    slug: "uniqlo-water-resistant-trench-coat",
    name: "Uniqlo Water-Resistant Trench Coat",
    category: "clothing",
    categoryLabel: "Clothing",
    gender: "women",
    price: 20978.85,
    currency: "ETB",
    tryOnSupported: true,
    specifications: {
      Brand: "Uniqlo",
      MSRP: "$129.90 USD (1 USD = 161.50 ETB)",
      Material: "65% Cotton, 35% Polyester Water-Repellent Twill",
      Fit: "Longline belted silhouette",
      Care: "Dry clean or gentle cold wash",
    },
    description:
      "Classic double-breasted trench coat with a water-repellent finish, storm flap, and removable waist belt for year-round layering.",
    fit: "Longline tailored fit designed to layer over knitwear.",
    fabric: "Water-Repellent Cotton Twill Blend",
    care: "Dry clean recommended.",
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
      "uniqlo-water-resistant-trench-coat",
      ["S", "M", "L"],
      ["Camel", "Black"],
    ),
  },
  {
    id: "prod-iphone-16-pro",
    slug: "apple-iphone-16-pro",
    name: "Apple iPhone 16 Pro",
    category: "smartphones",
    categoryLabel: "Smartphones",
    gender: "unisex",
    price: 161338.5,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Brand: "Apple",
      MSRP: "$999.00 USD (128GB, 1 USD = 161.50 ETB)",
      Display: "6.3-inch LTPO Super Retina XDR OLED, 120Hz ProMotion",
      Processor: "Apple A18 Pro (3nm), 8GB RAM",
      Camera: "48MP Main + 48MP Ultrawide + 12MP 5x Telephoto",
      Build: "Grade 5 Titanium, Ceramic Shield, IP68, USB-C 3.2 Gen 2",
    },
    description:
      "Apple iPhone 16 Pro with Grade 5 Titanium design, A18 Pro chip, 6.3-inch 120Hz ProMotion OLED display, dedicated Camera Control button, and 5x optical zoom.",
    fit: "Factory unlocked (eSIM + nano-SIM), Wi-Fi 7 & 5G.",
    fabric: "Grade 5 Titanium & Textured Matte Glass",
    care: "1-year Apple limited hardware warranty.",
    featured: true,
    images: ["/images/iphone-16-pro.jpg"],
    colors: [
      { name: "Natural Titanium", hex: "#A1A1AA" },
      { name: "Black Titanium", hex: "#18181B" },
      { name: "White Titanium", hex: "#F4F4F5" },
    ],
    sizes: ["128GB", "256GB", "512GB"],
    variants: buildVariants(
      "apple-iphone-16-pro",
      ["128GB", "256GB", "512GB"],
      ["Natural Titanium", "Black Titanium", "White Titanium"],
    ),
  },
  {
    id: "prod-galaxy-s24-ultra",
    slug: "samsung-galaxy-s24-ultra",
    name: "Samsung Galaxy S24 Ultra",
    category: "smartphones",
    categoryLabel: "Smartphones",
    gender: "unisex",
    price: 209788.5,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Brand: "Samsung",
      MSRP: "$1,299.00 USD (256GB, 1 USD = 161.50 ETB)",
      Display: "6.8-inch QHD+ Dynamic LTPO AMOLED 2X, 120Hz, 2,600 nits",
      Processor: "Snapdragon 8 Gen 3 for Galaxy, 12GB RAM",
      Camera: "200MP Main + 50MP 5x Periscope + 10MP 3x + 12MP Ultrawide",
      Battery: "5,000 mAh, 45W wired & 15W wireless charging, Built-in S Pen",
    },
    description:
      "Samsung Galaxy S24 Ultra featuring a 6.8-inch anti-reflective Corning Gorilla Armor display, 200MP quad camera system, Titanium frame, and integrated S Pen.",
    fit: "Unlocked dual-SIM 5G flagship with Samsung DeX & IP68 protection.",
    fabric: "Titanium Frame & Corning Gorilla Armor",
    care: "1-year manufacturer warranty included.",
    featured: false,
    images: ["/images/galaxy-s24-ultra.jpg"],
    colors: [
      { name: "Titanium Gray", hex: "#71717A" },
      { name: "Titanium Black", hex: "#18181B" },
    ],
    sizes: ["256GB", "512GB", "1TB"],
    variants: buildVariants(
      "samsung-galaxy-s24-ultra",
      ["256GB", "512GB", "1TB"],
      ["Titanium Gray", "Titanium Black"],
    ),
  },
  {
    id: "prod-macbook-air-m3",
    slug: "apple-macbook-air-13-m3",
    name: "Apple MacBook Air 13-inch (M3)",
    category: "electronics",
    categoryLabel: "Electronics",
    gender: "unisex",
    price: 161338.5,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Brand: "Apple",
      MSRP: "$999.00 USD (16GB / 256GB, 1 USD = 161.50 ETB)",
      Processor: "Apple M3 8-core CPU, 16-core Neural Engine",
      Memory: "16GB Unified RAM",
      Display: "13.6-inch Liquid Retina (2560 x 1664, 500 nits, P3)",
      Battery: "Up to 18 hours, MagSafe 3 + 2x Thunderbolt / USB 4",
      Weight: "1.24 kg (2.7 lbs) fanless aluminum",
    },
    description:
      "Ultra-thin 13.6-inch MacBook Air powered by the Apple M3 chip with 16GB unified memory, silent fanless design, and up to 18 hours of battery life.",
    fit: "Includes MagSafe 3 cable and USB-C power adapter.",
    fabric: "100% Recycled Aluminum Enclosure",
    care: "1-year Apple limited warranty.",
    featured: true,
    images: ["/images/macbook-air-m3.jpg"],
    colors: [
      { name: "Midnight", hex: "#18181B" },
      { name: "Space Gray", hex: "#71717A" },
      { name: "Starlight", hex: "#E4E4E7" },
    ],
    sizes: ["256GB SSD", "512GB SSD"],
    variants: buildVariants(
      "apple-macbook-air-13-m3",
      ["256GB SSD", "512GB SSD"],
      ["Midnight", "Space Gray", "Starlight"],
    ),
  },
  {
    id: "prod-sony-wh1000xm5",
    slug: "sony-wh-1000xm5-headphones",
    name: "Sony WH-1000XM5 Wireless ANC",
    category: "audio",
    categoryLabel: "Audio",
    gender: "unisex",
    price: 64598.39,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Brand: "Sony",
      MSRP: "$399.99 USD (1 USD = 161.50 ETB)",
      Processors: "Integrated Processor V1 + HD Noise Canceling QN1 (8 Mics)",
      Drivers: "30mm Dynamic Drivers (Hi-Res Audio, LDAC, DSEE Extreme)",
      Battery: "Up to 30 hours with ANC (40 hours ANC off), USB-PD quick charge",
      Weight: "249.5 grams, Bluetooth 5.2 Multipoint",
    },
    description:
      "Industry-leading Sony WH-1000XM5 wireless over-ear headphones with 8 microphones, dual noise-canceling processors, LDAC Hi-Res Audio, and 30-hour battery life.",
    fit: "Includes collapsible carry case, USB-C cable, and 3.5mm audio cable.",
    fabric: "Soft-fit synthetic leather & acoustic composite",
    care: "Wipe earpads gently with a dry microfiber cloth.",
    featured: true,
    images: ["/images/sony-wh1000xm5.jpg"],
    colors: [
      { name: "Black", hex: "#18181B" },
      { name: "Silver", hex: "#D4D4D8" },
    ],
    sizes: ["Standard"],
    variants: buildVariants(
      "sony-wh-1000xm5-headphones",
      ["Standard"],
      ["Black", "Silver"],
    ),
  },
  {
    id: "prod-airpods-pro-2",
    slug: "apple-airpods-pro-2-usbc",
    name: "Apple AirPods Pro (2nd Gen, USB-C)",
    category: "audio",
    categoryLabel: "Audio",
    gender: "unisex",
    price: 40213.5,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Brand: "Apple",
      MSRP: "$249.00 USD (1 USD = 161.50 ETB)",
      Chipset: "Apple H2 Headphone Chip + U1 MagSafe Case",
      Features: "Active Noise Cancellation, Adaptive Audio, Personalized Spatial Audio",
      Battery: "Up to 6 hrs single charge (30 hrs total with USB-C MagSafe case)",
      Durability: "IP54 dust, sweat, and water resistant",
    },
    description:
      "Apple AirPods Pro 2 with H2 acoustic chip, 2x Active Noise Cancellation, Adaptive Transparency, and IP54-rated USB-C MagSafe charging case.",
    fit: "Includes XS, S, M, L silicone ear tips and USB-C woven cable.",
    fabric: "Acoustic Polymer & Silicone Tips",
    care: "Keep charging contacts dry and clean.",
    featured: false,
    images: ["/images/airpods-pro-2.jpg"],
    colors: [{ name: "White", hex: "#FAFAFA" }],
    sizes: ["USB-C"],
    variants: buildVariants("apple-airpods-pro-2-usbc", ["USB-C"], ["White"]),
  },
  {
    id: "prod-apple-watch-series-10",
    slug: "apple-watch-series-10-gps",
    name: "Apple Watch Series 10 (GPS)",
    category: "accessories",
    categoryLabel: "Accessories",
    gender: "unisex",
    price: 64438.5,
    currency: "ETB",
    tryOnSupported: false,
    specifications: {
      Brand: "Apple",
      MSRP: "$399.00 USD (42mm GPS, 1 USD = 161.50 ETB)",
      Display: "Wide-angle Always-On Retina OLED (9.7mm thin case)",
      Processor: "S10 SiP dual-core processor, 64GB storage",
      Health: "ECG, Heart Rate, Sleep Apnea notifications, Depth & Water Temp",
      Charging: "Fast charge (80% in ~30 mins), 50m water resistance",
    },
    description:
      "The thinnest Apple Watch ever at 9.7mm, featuring a wide-angle Always-On OLED display, S10 SiP processor, fast charging, and 50m water resistance.",
    fit: "Available in 42mm and 46mm aluminum cases with Sport Band.",
    fabric: "100% Recycled Aluminum & Fluoroelastomer Band",
    care: "Rinse with fresh water after swimming.",
    featured: false,
    images: ["/images/apple-watch-s10.jpg"],
    colors: [
      { name: "Jet Black", hex: "#18181B" },
      { name: "Silver", hex: "#D4D4D8" },
      { name: "Rose Gold", hex: "#D6A89C" },
    ],
    sizes: ["42mm", "46mm"],
    variants: buildVariants(
      "apple-watch-series-10-gps",
      ["42mm", "46mm"],
      ["Jet Black", "Silver", "Rose Gold"],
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
