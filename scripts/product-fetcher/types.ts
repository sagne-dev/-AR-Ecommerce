import { z } from "zod";

export type ProductAvailability = "in_stock" | "out_of_stock";

export const normalizedProductSchema = z.object({
  title: z.string().nullable(),
  price: z.number().finite().nonnegative().nullable(),
  currency: z.string().min(3).max(10).nullable(),
  availability: z.enum(["in_stock", "out_of_stock"]).nullable(),
  description: z.string().nullable(),
  images: z.array(z.string().url()),
  brand: z.string().nullable(),
  sku: z.string().nullable(),
  source_url: z.string().url(),
  fetched_at: z.string().datetime(),
});

export type NormalizedProduct = z.infer<typeof normalizedProductSchema>;

export interface SelectorRule {
  selector: string;
  attribute?: string;
}

export interface DomainSelectorConfig {
  title?: SelectorRule[];
  price?: SelectorRule[];
  currency?: SelectorRule[];
  availability?: SelectorRule[];
  description?: SelectorRule[];
  images?: SelectorRule[];
  brand?: SelectorRule[];
  sku?: SelectorRule[];
}

export interface ApiAdapterResult {
  handled: boolean;
  product?: Partial<NormalizedProduct>;
}

export type DomainApiAdapter = (
  url: URL,
  fetchFn: (targetUrl: string) => Promise<Response>,
) => Promise<ApiAdapterResult>;

export interface FetchProductOptions {
  userAgent?: string;
  timeoutMs?: number;
  maxRetries?: number;
  cacheTtlMs?: number;
  minRequestIntervalMs?: number;
  bypassCache?: boolean;
  respectRobotsTxt?: boolean;
  customSelectors?: Record<string, DomainSelectorConfig>;
}
