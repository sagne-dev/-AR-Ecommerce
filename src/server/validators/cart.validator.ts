import { z } from "zod";

export const addCartItemSchema = z.object({
  productVariantId: z.string().uuid("Invalid productVariantId format."),
  quantity: z
    .number()
    .int("Quantity must be an integer.")
    .min(1, "Quantity must be at least 1.")
    .max(99, "Quantity cannot exceed 99."),
});

export const updateCartItemSchema = z.object({
  quantity: z
    .number()
    .int("Quantity must be an integer.")
    .min(1, "Quantity must be at least 1.")
    .max(99, "Quantity cannot exceed 99."),
});

export const cartItemIdSchema = z
  .string()
  .uuid("Invalid cart item identifier.");

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
