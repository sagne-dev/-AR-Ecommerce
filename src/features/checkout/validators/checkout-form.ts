import { z } from "zod";

export const checkoutFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100),
  email: z.string().trim().email("Please enter a valid email address."),
  shippingAddress: z
    .string()
    .trim()
    .min(5, "Please enter a complete street address.")
    .max(200),
  city: z.string().trim().min(2, "City is required.").max(100),
  postalCode: z
    .string()
    .trim()
    .min(3, "Postal code is required.")
    .max(20),
  customerNote: z.string().trim().max(300).optional(),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
