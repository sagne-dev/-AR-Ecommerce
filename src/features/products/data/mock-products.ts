import { ALL_CATALOG_PRODUCTS } from "@/features/products/data/catalog-seed-data";
import type {
  CategoryItem,
  Product,
  ProductCategorySlug,
} from "@/features/products/types";

export const CATEGORIES: CategoryItem[] = [
  {
    slug: "jackets",
    name: "Jackets",
    description: "Utility, field, puffer, and bomber jackets from top outdoor & studio labels.",
    image: "/images/cargo-jacket.jpg",
  },
  {
    slug: "hoodies",
    name: "Hoodies",
    description: "Heavyweight French terry and technical fleece pullovers.",
    image: "/images/charcoal-hoodie.jpg",
  },
  {
    slug: "clothing",
    name: "Clothing",
    description: "Tailored blazers, trench coats, merino knitwear, and overcoats.",
    image: "/images/solene-blazer.jpg",
  },
  {
    slug: "smartphones",
    name: "Smartphones",
    description: "Unlocked Apple, Samsung, Google, and OnePlus flagships.",
    image: "/images/iphone-16-pro.jpg",
  },
  {
    slug: "electronics",
    name: "Electronics",
    description: "MacBook Air/Pro, iPads, ultrabooks, and creator hardware.",
    image: "/images/macbook-air-m3.jpg",
  },
  {
    slug: "audio",
    name: "Audio",
    description: "Sony, Apple, Bose, and Sennheiser ANC headphones & earbuds.",
    image: "/images/sony-wh1000xm5.jpg",
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Smartwatches, mechanical timepieces, backpacks, and everyday carry.",
    image: "/images/apple-watch-s10.jpg",
  },
];

export const MOCK_PRODUCTS: Product[] = ALL_CATALOG_PRODUCTS;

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
