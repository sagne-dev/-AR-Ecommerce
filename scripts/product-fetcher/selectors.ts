import type { DomainSelectorConfig } from "./types";

/**
 * Per-domain CSS selector fallback configuration.
 * Add or override entries by hostname (e.g., "example-shop.com").
 * Rules are evaluated in order until a non-empty value is found.
 */
export const DEFAULT_DOMAIN_SELECTORS: Record<string, DomainSelectorConfig> = {
  "amazon.com": {
    title: [{ selector: "#productTitle" }],
    price: [
      { selector: ".a-price .a-offscreen" },
      { selector: "#priceblock_ourprice" },
    ],
    availability: [{ selector: "#availability span" }],
    description: [{ selector: "#feature-bullets" }],
    images: [
      { selector: "#landingImage", attribute: "data-old-hires" },
      { selector: "#landingImage", attribute: "src" },
    ],
    brand: [{ selector: "#bylineInfo" }],
  },
  default: {
    title: [
      { selector: "h1[itemprop='name']" },
      { selector: "h1.product-title" },
      { selector: "h1.product_title" },
      { selector: "h1" },
    ],
    price: [
      { selector: "[itemprop='price']", attribute: "content" },
      { selector: "[data-product-price]" },
      { selector: ".product-price" },
      { selector: ".price" },
    ],
    currency: [
      { selector: "[itemprop='priceCurrency']", attribute: "content" },
    ],
    availability: [
      { selector: "[itemprop='availability']", attribute: "href" },
      { selector: ".stock" },
      { selector: ".availability" },
    ],
    description: [
      { selector: "[itemprop='description']" },
      { selector: ".product-description" },
      { selector: "#product-description" },
    ],
    images: [
      { selector: "[itemprop='image']", attribute: "src" },
      { selector: ".product-gallery img", attribute: "src" },
      { selector: "img.product-image", attribute: "src" },
    ],
    brand: [{ selector: "[itemprop='brand']" }, { selector: ".product-brand" }],
    sku: [{ selector: "[itemprop='sku']" }, { selector: "[data-sku]" }],
  },
};

export function resolveSelectorsForHost(
  hostname: string,
  overrides?: Record<string, DomainSelectorConfig>,
): DomainSelectorConfig {
  const normalizedHost = hostname.replace(/^www\./i, "").toLowerCase();
  const baseDefault = DEFAULT_DOMAIN_SELECTORS.default ?? {};
  const builtInHost = DEFAULT_DOMAIN_SELECTORS[normalizedHost] ?? {};
  const userHost = overrides?.[normalizedHost] ?? overrides?.[hostname] ?? {};

  return {
    title: userHost.title ?? builtInHost.title ?? baseDefault.title,
    price: userHost.price ?? builtInHost.price ?? baseDefault.price,
    currency: userHost.currency ?? builtInHost.currency ?? baseDefault.currency,
    availability:
      userHost.availability ??
      builtInHost.availability ??
      baseDefault.availability,
    description:
      userHost.description ?? builtInHost.description ?? baseDefault.description,
    images: userHost.images ?? builtInHost.images ?? baseDefault.images,
    brand: userHost.brand ?? builtInHost.brand ?? baseDefault.brand,
    sku: userHost.sku ?? builtInHost.sku ?? baseDefault.sku,
  };
}
