import { z } from "zod";

export const checkoutRequestSchema = z
  .object({
    customerNote: z.string().trim().max(300).optional(),
    customerName: z.string().trim().min(2).max(120).optional(),
    customerEmail: z.string().trim().email().optional(),
    customerPhone: z.string().trim().max(40).optional(),
    customerCity: z.string().trim().max(80).optional(),
  })
  .optional()
  .default({});

export type CheckoutRequestInput = z.infer<typeof checkoutRequestSchema>;
