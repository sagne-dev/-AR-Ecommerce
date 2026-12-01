import type {
  DomainApiAdapter,
  DomainSelectorConfig,
  NormalizedProduct,
  ProductAvailability,
  SelectorRule,
} from "./types";

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
}

export function stripHtml(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const withoutScripts = raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");
  const plain = decodeHtmlEntities(withoutScripts.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > 0 ? plain : null;
}

export function parsePriceNumber(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? raw : null;
  }
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/[^0-9.,]/g, "").trim();
  if (!cleaned) return null;

  // Handle "1,299.00" vs "1299,00"
  const normalized =
    cleaned.includes(",") && cleaned.includes(".")
      ? cleaned.replace(/,/g, "")
      : cleaned.includes(",") && /,\d{2}$/.test(cleaned)
        ? cleaned.replace(",", ".")
        : cleaned.replace(/,/g, "");

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function normalizeCurrency(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toUpperCase();
  if (/^[A-Z]{3}$/.test(trimmed)) return trimmed;
  if (trimmed === "$" || trimmed === "US$") return "USD";
  if (trimmed === "€") return "EUR";
  if (trimmed === "£") return "GBP";
  if (trimmed === "BIRR" || trimmed === "BR") return "ETB";
  return null;
}

export function normalizeAvailability(raw: unknown): ProductAvailability | null {
  if (typeof raw === "boolean") {
    return raw ? "in_stock" : "out_of_stock";
  }
  if (typeof raw !== "string") return null;
  const lower = raw.toLowerCase();
  if (
    lower.includes("instock") ||
    lower.includes("in_stock") ||
    lower.includes("in stock") ||
    lower.includes("available")
  ) {
    return "in_stock";
  }
  if (
    lower.includes("outofstock") ||
    lower.includes("out_of_stock") ||
    lower.includes("out of stock") ||
    lower.includes("soldout") ||
    lower.includes("sold out") ||
    lower.includes("unavailable")
  ) {
    return "out_of_stock";
  }
  return null;
}

export function resolveImageUrls(
  candidates: unknown[],
  baseUrl: string,
): string[] {
  const seen = new Set<string>();
  const resolved: string[] = [];

  for (const item of candidates) {
    let rawUrl: string | null = null;
    if (typeof item === "string") {
      rawUrl = item.trim();
    } else if (item && typeof item === "object" && "url" in item) {
      const val = (item as { url?: unknown }).url;
      if (typeof val === "string") rawUrl = val.trim();
    }
    if (!rawUrl || rawUrl.startsWith("data:")) continue;

    try {
      const abs = new URL(rawUrl, baseUrl).toString();
      if (!seen.has(abs)) {
        seen.add(abs);
        resolved.push(abs);
      }
    } catch {
      // Ignore malformed image URLs
    }
  }
  return resolved;
}

/**
 * Tier 1: Official / Platform API adapter (Shopify product JSON endpoint).
 */
export const shopifyJsonAdapter: DomainApiAdapter = async (url, fetchFn) => {
  const match = url.pathname.match(/(\/products\/[^/?#]+)\/?$/i);
  if (!match) {
    return { handled: false };
  }

  const jsonUrl = `${url.origin}${match[1]}.json`;
  try {
    const res = await fetchFn(jsonUrl);
    if (!res.ok) return { handled: false };

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("json")) return { handled: false };

    const payload = (await res.json()) as {
      product?: {
        id?: number | string;
        title?: string;
        body_html?: string;
        vendor?: string;
        images?: Array<{ src?: string }>;
        variants?: Array<{
          price?: string;
          sku?: string;
          available?: boolean;
          inventory_quantity?: number;
        }>;
      };
    };

    if (!payload.product || !payload.product.title) {
      return { handled: false };
    }

    const firstVariant = payload.product.variants?.[0];
    const isAvailable =
      typeof firstVariant?.available === "boolean"
        ? firstVariant.available
        : typeof firstVariant?.inventory_quantity === "number"
          ? firstVariant.inventory_quantity > 0
          : null;

    return {
      handled: true,
      product: {
        title: stripHtml(payload.product.title),
        price: parsePriceNumber(firstVariant?.price),
        currency: "USD",
        availability:
          isAvailable === null
            ? null
            : isAvailable
              ? "in_stock"
              : "out_of_stock",
        description: stripHtml(payload.product.body_html),
        images: resolveImageUrls(
          (payload.product.images ?? []).map((i) => i.src),
          url.toString(),
        ),
        brand: payload.product.vendor?.trim() || null,
        sku:
          firstVariant?.sku?.trim() ||
          (payload.product.id !== undefined ? String(payload.product.id) : null),
      },
    };
  } catch {
    return { handled: false };
  }
};

function findProductNode(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findProductNode(item);
      if (found) return found;
    }
    return null;
  }

  const record = node as Record<string, unknown>;
  const rawType = record["@type"];
  const types = Array.isArray(rawType) ? rawType : [rawType];
  if (
    types.some(
      (t) =>
        typeof t === "string" &&
        (t === "Product" || t.endsWith("/Product") || t === "ProductGroup"),
    )
  ) {
    return record;
  }

  if (Array.isArray(record["@graph"])) {
    return findProductNode(record["@graph"]);
  }

  return null;
}

/**
 * Tier 2A: JSON-LD schema.org/Product extractor.
 */
export function extractFromJsonLd(
  html: string,
  baseUrl: string,
): Partial<NormalizedProduct> {
  const scriptRegex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    const rawJson = match[1]?.trim();
    if (!rawJson) continue;

    try {
      const parsed = JSON.parse(rawJson) as unknown;
      const productNode = findProductNode(parsed);
      if (!productNode) continue;

      const rawOffers = productNode.offers;
      const offerObj = Array.isArray(rawOffers)
        ? (rawOffers[0] as Record<string, unknown> | undefined)
        : (rawOffers as Record<string, unknown> | undefined);

      const rawPrice = offerObj?.price ?? offerObj?.lowPrice;
      const rawBrand = productNode.brand;
      const brandName =
        typeof rawBrand === "string"
          ? rawBrand.trim()
          : rawBrand && typeof rawBrand === "object" && "name" in rawBrand
            ? String((rawBrand as { name?: unknown }).name ?? "").trim()
            : null;

      const rawImages = Array.isArray(productNode.image)
        ? productNode.image
        : productNode.image
          ? [productNode.image]
          : [];

      const rawSku = productNode.sku ?? productNode.productID ?? productNode.mpn;

      return {
        title:
          typeof productNode.name === "string"
            ? stripHtml(productNode.name)
            : null,
        price: parsePriceNumber(rawPrice),
        currency: normalizeCurrency(offerObj?.priceCurrency),
        availability: normalizeAvailability(offerObj?.availability),
        description:
          typeof productNode.description === "string"
            ? stripHtml(productNode.description)
            : null,
        images: resolveImageUrls(rawImages, baseUrl),
        brand: brandName || null,
        sku: typeof rawSku === "string" && rawSku.trim() ? rawSku.trim() : null,
      };
    } catch {
      // Malformed JSON-LD block; continue checking remaining scripts
    }
  }

  return {};
}

function readMetaAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(tag)) !== null) {
    const key = match[1]?.toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? "";
    if (key) attrs[key] = decodeHtmlEntities(val);
  }
  return attrs;
}

/**
 * Tier 2B: OpenGraph & standard meta tag extractor.
 */
export function extractFromMetaTags(
  html: string,
  baseUrl: string,
): Partial<NormalizedProduct> {
  const metaMap = new Map<string, string[]>();
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];

  for (const tag of metaTags) {
    const attrs = readMetaAttributes(tag);
    const key = (attrs.property || attrs.name || attrs.itemprop || "").toLowerCase();
    const content = attrs.content?.trim();
    if (!key || !content) continue;
    const existing = metaMap.get(key) ?? [];
    existing.push(content);
    metaMap.set(key, existing);
  }

  const first = (keys: string[]): string | null => {
    for (const k of keys) {
      const val = metaMap.get(k)?.[0];
      if (val) return val;
    }
    return null;
  };

  const ogImages = [
    ...(metaMap.get("og:image:secure_url") ?? []),
    ...(metaMap.get("og:image") ?? []),
    ...(metaMap.get("twitter:image") ?? []),
  ];

  return {
    title: stripHtml(first(["og:title", "twitter:title"])),
    price: parsePriceNumber(
      first(["product:price:amount", "og:price:amount", "price"]),
    ),
    currency: normalizeCurrency(
      first(["product:price:currency", "og:price:currency", "pricecurrency"]),
    ),
    availability: normalizeAvailability(
      first(["product:availability", "og:availability", "availability"]),
    ),
    description: stripHtml(first(["og:description", "description"])),
    images: resolveImageUrls(ogImages, baseUrl),
    brand: stripHtml(first(["product:brand", "og:brand", "brand"])),
    sku: first(["product:retailer_item_id", "sku"]),
  };
}

function escapeRegExp(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function querySelectorValues(
  html: string,
  rule: SelectorRule,
): string[] {
  // Supports common selector segments: #id, .class, tag, tag.class, [attr], [attr='val'], and descendant chains.
  const parts = rule.selector.trim().split(/\s+/);
  const targetToken = parts[parts.length - 1] ?? "";
  if (!targetToken) return [];

  const tagMatch = targetToken.match(/^[a-zA-Z0-9]+/);
  const tagName = tagMatch ? tagMatch[0] : "[a-zA-Z0-9]+";
  const idMatch = targetToken.match(/#([a-zA-Z0-9_-]+)/);
  const classMatches = [...targetToken.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map(
    (m) => m[1]!,
  );
  const attrMatch = targetToken.match(
    /\[([a-zA-Z0-9_:-]+)(?:=["']?([^"'\]]+)["']?)?\]/,
  );

  const elementRegex = new RegExp(
    `<(${tagName})\\b([^>]*)(?:>([\\s\\S]*?)<\\/\\1>|\\s*\\/?>)`,
    "gi",
  );

  const results: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = elementRegex.exec(html)) !== null) {
    const rawAttrs = m[2] ?? "";
    const innerHtml = m[3] ?? "";
    const attrs = readMetaAttributes(`<el ${rawAttrs}>`);

    if (idMatch && attrs.id !== idMatch[1]) continue;
    if (
      classMatches.length > 0 &&
      !classMatches.every((cls) =>
        new RegExp(`(?:^|\\s)${escapeRegExp(cls)}(?:\\s|$)`).test(
          attrs.class ?? "",
        ),
      )
    ) {
      continue;
    }
    if (attrMatch) {
      const attrKey = attrMatch[1]!.toLowerCase();
      const expectedVal = attrMatch[2];
      if (!(attrKey in attrs)) continue;
      if (expectedVal !== undefined && attrs[attrKey] !== expectedVal) continue;
    }

    const value = rule.attribute
      ? attrs[rule.attribute.toLowerCase()]
      : stripHtml(innerHtml);
    if (value && value.trim()) {
      results.push(value.trim());
    }
  }

  return results;
}

/**
 * Tier 3: Targeted CSS selector fallback extractor.
 */
export function extractFromSelectors(
  html: string,
  selectors: DomainSelectorConfig,
  baseUrl: string,
): Partial<NormalizedProduct> {
  const firstMatch = (rules?: SelectorRule[]): string | null => {
    if (!rules) return null;
    for (const rule of rules) {
      const matches = querySelectorValues(html, rule);
      if (matches[0]) return matches[0];
    }
    return null;
  };

  const allImages: string[] = [];
  for (const rule of selectors.images ?? []) {
    allImages.push(...querySelectorValues(html, rule));
  }

  return {
    title: stripHtml(firstMatch(selectors.title)),
    price: parsePriceNumber(firstMatch(selectors.price)),
    currency: normalizeCurrency(firstMatch(selectors.currency)),
    availability: normalizeAvailability(firstMatch(selectors.availability)),
    description: stripHtml(firstMatch(selectors.description)),
    images: resolveImageUrls(allImages, baseUrl),
    brand: stripHtml(firstMatch(selectors.brand)),
    sku: firstMatch(selectors.sku),
  };
}
