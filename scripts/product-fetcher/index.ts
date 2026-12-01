import { TtlCache } from "./cache";
import {
  extractFromJsonLd,
  extractFromMetaTags,
  extractFromSelectors,
  shopifyJsonAdapter,
} from "./extractors";
import { CompliantHttpClient } from "./http-client";
import { resolveSelectorsForHost } from "./selectors";
import {
  normalizedProductSchema,
  type DomainApiAdapter,
  type FetchProductOptions,
  type NormalizedProduct,
} from "./types";

const DEFAULT_USER_AGENT =
  "VirtualFitProductFetcher/1.0 (+https://github.com/sagne-dev/-AR-Ecommerce)";
const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const productCache = new TtlCache<NormalizedProduct>(DEFAULT_CACHE_TTL_MS);

export function clearProductFetcherCache(): void {
  productCache.clear();
}

function mergeProductLayers(
  layers: Array<Partial<NormalizedProduct>>,
  sourceUrl: string,
): NormalizedProduct {
  const pick = <K extends keyof NormalizedProduct>(
    key: K,
  ): NormalizedProduct[K] | null => {
    for (const layer of layers) {
      const val = layer[key];
      if (val !== undefined && val !== null && val !== "") {
        return val as NormalizedProduct[K];
      }
    }
    return null;
  };

  const mergedImages: string[] = [];
  const seen = new Set<string>();
  for (const layer of layers) {
    for (const img of layer.images ?? []) {
      if (!seen.has(img)) {
        seen.add(img);
        mergedImages.push(img);
      }
    }
  }

  return normalizedProductSchema.parse({
    title: pick("title"),
    price: pick("price"),
    currency: pick("currency"),
    availability: pick("availability"),
    description: pick("description"),
    images: mergedImages,
    brand: pick("brand"),
    sku: pick("sku"),
    source_url: sourceUrl,
    fetched_at: new Date().toISOString(),
  });
}

export interface ProductFetcherDependencies {
  fetchImpl?: typeof fetch;
  apiAdapters?: DomainApiAdapter[];
}

export async function fetchNormalizedProduct(
  rawUrl: string,
  options: FetchProductOptions = {},
  deps: ProductFetcherDependencies = {},
): Promise<NormalizedProduct> {
  const parsedUrl = new URL(rawUrl);
  const normalizedUrl = parsedUrl.toString();
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;

  if (!options.bypassCache) {
    const cached = productCache.get(normalizedUrl);
    if (cached) {
      return cached;
    }
  }

  const client = new CompliantHttpClient({
    userAgent: options.userAgent ?? DEFAULT_USER_AGENT,
    timeoutMs: options.timeoutMs ?? 10000,
    maxRetries: options.maxRetries ?? 2,
    minRequestIntervalMs: options.minRequestIntervalMs ?? 500,
    respectRobotsTxt: options.respectRobotsTxt ?? true,
    fetchImpl: deps.fetchImpl,
  });

  // 1. Official / Platform API check (e.g., Shopify .json product endpoint)
  const adapters = deps.apiAdapters ?? [shopifyJsonAdapter];
  const apiLayers: Array<Partial<NormalizedProduct>> = [];

  for (const adapter of adapters) {
    const res = await adapter(parsedUrl, (target) =>
      client.fetchWithRetry(target, "application/json"),
    );
    if (res.handled && res.product) {
      apiLayers.push(res.product);
      // If API returned a complete core record, return immediately without scraping HTML.
      if (res.product.title && res.product.price !== null) {
        const normalized = mergeProductLayers(apiLayers, normalizedUrl);
        productCache.set(normalizedUrl, normalized, cacheTtlMs);
        return normalized;
      }
    }
  }

  // 2. Fetch HTML and extract structured metadata (JSON-LD -> OpenGraph/Meta)
  const response = await client.fetchWithRetry(normalizedUrl);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch product page (${response.status} ${response.statusText})`,
    );
  }

  const html = await response.text();
  const jsonLdLayer = extractFromJsonLd(html, normalizedUrl);
  const metaLayer = extractFromMetaTags(html, normalizedUrl);

  // 3. Targeted HTML/CSS selector fallback for any fields still missing
  const selectors = resolveSelectorsForHost(
    parsedUrl.hostname,
    options.customSelectors,
  );
  const selectorLayer = extractFromSelectors(html, selectors, normalizedUrl);

  const normalized = mergeProductLayers(
    [...apiLayers, jsonLdLayer, metaLayer, selectorLayer],
    normalizedUrl,
  );

  productCache.set(normalizedUrl, normalized, cacheTtlMs);
  return normalized;
}
