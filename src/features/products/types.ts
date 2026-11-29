export type ProductCategorySlug =
  | "jackets"
  | "sweaters"
  | "hoodies"
  | "overcoats"
  | "blazers";

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface ProductVariantOption {
  id: string;
  size: string;
  color: string;
  sku: string;
  stockQuantity: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategorySlug;
  categoryLabel: string;
  gender: "women" | "men" | "unisex";
  price: number;
  compareAtPrice?: number;
  currency: "USD";
  description: string;
  fit: string;
  fabric: string;
  care: string;
  featured: boolean;
  images: string[];
  colors: ProductColorOption[];
  sizes: string[];
  variants: ProductVariantOption[];
}

export interface CategoryItem {
  slug: ProductCategorySlug;
  name: string;
  description: string;
  image: string;
}
