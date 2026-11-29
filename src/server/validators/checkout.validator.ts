import { z } from "zod";

export const checkoutRequestSchema = z
  .object({
    customerNote: z.string().trim().max(300).optional(),
  })
  .optional()
  .default({});

export type CheckoutRequestInput = z.infer<typeof checkoutRequestSchema>;
