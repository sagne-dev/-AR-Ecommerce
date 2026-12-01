import { z } from "zod";

export const ADMIN_CATEGORY_SLUGS = [
  "jackets",
  "hoodies",
  "clothing",
  "smartphones",
  "electronics",
  "audio",
  "accessories",
] as const;

export const adminCategorySlugSchema = z.enum(ADMIN_CATEGORY_SLUGS);

export const adminProductIdSchema = z
  .string()
  .uuid("Product ID must be a valid UUID.");

export const adminVariantInputSchema = z.object({
  id: z.string().uuid().optional(),
  size: z.string().trim().max(60).optional().default("Standard"),
  color: z.string().trim().max(60).optional().default("Default"),
  sku: z.string().trim().max(80).optional(),
  stockQuantity: z.coerce
    .number()
    .int("Stock quantity must be an integer.")
    .min(0, "Stock quantity cannot be negative.")
    .max(100000, "Stock quantity is too large."),
});

const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "Product image URL or path is required.")
  .refine(
    (val) =>
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Image URL must be a relative path (/images/...) or an http(s) URL.",
  );

export const adminProductCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters.")
    .max(160, "Product name must be at most 160 characters."),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case.")
    .optional(),
  categorySlug: adminCategorySlugSchema,
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters.")
    .max(3000, "Description must be at most 3000 characters."),
  price: z.coerce
    .number()
    .positive("ETB price must be greater than 0.")
    .max(10000000, "Price exceeds maximum allowed."),
  compareAtPrice: z.coerce
    .number()
    .positive("Compare-at price must be greater than 0.")
    .max(10000000)
    .nullable()
    .optional(),
  gender: z.enum(["women", "men", "unisex"]).default("unisex"),
  tryOnSupported: z.boolean().default(true),
  isActive: z.boolean().default(true),
  imageUrl: imageUrlSchema,
  specifications: z
    .record(z.string().trim().min(1), z.string().trim().min(1))
    .optional()
    .default({}),
  variants: z
    .array(adminVariantInputSchema)
    .min(1, "At least one variant with stock quantity is required."),
});

export const adminProductUpdateSchema = adminProductCreateSchema.partial();

export type AdminProductCreateInput = z.infer<typeof adminProductCreateSchema>;
export type AdminProductUpdateInput = z.infer<typeof adminProductUpdateSchema>;
export type AdminVariantInput = z.infer<typeof adminVariantInputSchema>;

export function slugifyProductName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base.length > 0 ? base : `product-${Date.now()}`;
}
