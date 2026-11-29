import { z } from "zod";

const MAX_DATA_URL_LENGTH = 6 * 1024 * 1024; // ~6MB base64 string limit

export const tryOnAiRequestSchema = z.object({
  productSlug: z
    .string()
    .trim()
    .min(1, "Product slug is required.")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Invalid product slug format."),
  userImageDataUrl: z
    .string()
    .min(20, "Please upload or capture a photo first.")
    .max(MAX_DATA_URL_LENGTH, "Uploaded photo exceeds the 6MB size limit.")
    .regex(
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/,
      "Photo must be a valid PNG, JPEG, or WebP image.",
    ),
  consentAccepted: z.literal(true, {
    error: "Explicit user consent is required before AI photo processing.",
  }),
});

export type TryOnAiRequestInput = z.infer<typeof tryOnAiRequestSchema>;
