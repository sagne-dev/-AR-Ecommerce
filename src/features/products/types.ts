export type ProductCategorySlug =
  | "jackets"
  | "hoodies"
  | "clothing"
  | "smartphones"
  | "electronics"
  | "audio"
  | "accessories";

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
  currency: "ETB";
  tryOnSupported: boolean;
  specifications?: Record<string, string>;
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
