import { z } from "zod";

export const checkoutFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100),
  email: z.string().trim().email("Please enter a valid email address."),
  customerNote: z.string().trim().max(300).optional(),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
