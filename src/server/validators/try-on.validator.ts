import { z } from "zod";

const MAX_CUSTOMER_IMAGE_LENGTH = 6 * 1024 * 1024; // ~6MB base64 data URL

export const tryOnRequestSchema = z.object({
  productSlug: z
    .string()
    .trim()
    .min(1, "Product slug is required.")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Invalid product slug format."),
  customerImageDataUrl: z
    .string()
    .min(20, "Customer photo is required.")
    .max(MAX_CUSTOMER_IMAGE_LENGTH, "Customer photo exceeds the 6MB size limit.")
    .regex(
      /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/,
      "Customer photo must be a valid PNG, JPEG, or WebP image.",
    ),
});

export type TryOnRequestInput = z.infer<typeof tryOnRequestSchema>;
