import { z } from "zod";

export const productListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  page: z.preprocess(
    (val) => (val === undefined || val === "" ? 1 : val),
    z.coerce.number().int().min(1),
  ),
  limit: z.preprocess(
    (val) => (val === undefined || val === "" ? 12 : val),
    z.coerce.number().int().min(1).max(200),
  ),
  sort: z.enum(["relevance", "price_asc", "price_desc", "newest"]).default("relevance"),
});

export const productSlugSchema = z
  .string()
  .trim()
  .min(1, "Product slug is required.")
  .max(120)
  .regex(/^[a-z0-9-]+$/, "Invalid product slug format.");

export type ProductListQuery = z.infer<typeof productListQuerySchema>;
