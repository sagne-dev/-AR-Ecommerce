// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearProductFetcherCache,
  fetchNormalizedProduct,
} from "../../scripts/product-fetcher/index";
import { RobotsDisallowedError } from "../../scripts/product-fetcher/http-client";
import {
  isPathAllowedByRobots,
  parseRobotsTxt,
} from "../../scripts/product-fetcher/robots";

beforeEach(() => {
  clearProductFetcherCache();
});

describe("robots.txt parser and policy", () => {
  it("parses Disallow, Allow, and Crawl-delay directives", () => {
    const policy = parseRobotsTxt(
      `
      User-agent: *
      Disallow: /private/
      Allow: /private/public-item
      Crawl-delay: 2
      `,
      "VirtualFitProductFetcher/1.0",
    );

    expect(policy.crawlDelayMs).toBe(2000);
    expect(isPathAllowedByRobots("/products/jacket", policy)).toBe(true);
    expect(isPathAllowedByRobots("/private/secret", policy)).toBe(false);
    expect(isPathAllowedByRobots("/private/public-item", policy)).toBe(true);
  });
});

describe("fetchNormalizedProduct prioritized extraction & compliance", () => {
  it("Tier 1: extracts from Shopify JSON API when available", async () => {
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) {
        return new Response("User-agent: *\nAllow: /", { status: 200 });
      }
      if (url.endsWith("/products/dream-blazer.json")) {
        return new Response(
          JSON.stringify({
            product: {
              id: 98765,
              title: "Everlane Dream Blazer",
              vendor: "Everlane",
              body_html: "<p>Soft <strong>double-knit</strong> blazer.</p>",
              images: [{ src: "https://cdn.example.com/blazer-hd.jpg" }],
              variants: [{ price: "168.00", sku: "EV-BLZ-M", available: true }],
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("Not found", { status: 404 });
    });

    const result = await fetchNormalizedProduct(
      "https://shop.example.com/products/dream-blazer",
      { minRequestIntervalMs: 0 },
      { fetchImpl: mockFetch as unknown as typeof fetch },
    );

    expect(result.title).toBe("Everlane Dream Blazer");
    expect(result.price).toBe(168);
    expect(result.currency).toBe("USD");
    expect(result.availability).toBe("in_stock");
    expect(result.description).toBe("Soft double-knit blazer.");
    expect(result.images).toEqual(["https://cdn.example.com/blazer-hd.jpg"]);
    expect(result.brand).toBe("Everlane");
    expect(result.sku).toBe("EV-BLZ-M");
    expect(result.source_url).toBe("https://shop.example.com/products/dream-blazer");
    expect(Number.isNaN(Date.parse(result.fetched_at))).toBe(false);
  });

  it("Tier 2: extracts JSON-LD schema.org/Product and OpenGraph metadata", async () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <meta property="og:image" content="/media/phone-og.jpg" />
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Apple iPhone 16 Pro",
              "description": "<div>Grade 5 <em>Titanium</em> &amp; A18 Pro.</div>",
              "sku": "IPH16P-256",
              "brand": { "@type": "Brand", "name": "Apple" },
              "image": ["https://cdn.example.com/iphone-1.jpg"],
              "offers": {
                "@type": "Offer",
                "price": "161338.50",
                "priceCurrency": "ETB",
                "availability": "https://schema.org/InStock"
              }
            }
          </script>
        </head>
        <body><h1>Fallback Title</h1></body>
      </html>
    `;

    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) {
        return new Response("User-agent: *\nAllow: /", { status: 200 });
      }
      if (url.endsWith(".json")) {
        return new Response("{}", { status: 404 });
      }
      return new Response(html, {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    });

    const result = await fetchNormalizedProduct(
      "https://store.example.et/items/iphone-16-pro",
      { minRequestIntervalMs: 0 },
      { fetchImpl: mockFetch as unknown as typeof fetch },
    );

    expect(result.title).toBe("Apple iPhone 16 Pro");
    expect(result.price).toBe(161338.5);
    expect(result.currency).toBe("ETB");
    expect(result.availability).toBe("in_stock");
    expect(result.description).toBe("Grade 5 Titanium & A18 Pro.");
    expect(result.images).toContain("https://cdn.example.com/iphone-1.jpg");
    expect(result.images).toContain("https://store.example.et/media/phone-og.jpg");
    expect(result.brand).toBe("Apple");
    expect(result.sku).toBe("IPH16P-256");
  });

  it("Tier 3: falls back to custom CSS selectors and returns null for missing fields", async () => {
    const html = `
      <html>
        <body>
          <h1 class="custom-title">Sony WH-1000XM5</h1>
          <span class="custom-price">ETB 64,598.39</span>
          <img class="hero-img" src="/images/sony.jpg" />
        </body>
      </html>
    `;

    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) {
        return new Response("", { status: 404 });
      }
      return new Response(html, { status: 200 });
    });

    const result = await fetchNormalizedProduct(
      "https://custom-shop.example.com/sony-xm5",
      {
        minRequestIntervalMs: 0,
        customSelectors: {
          "custom-shop.example.com": {
            title: [{ selector: "h1.custom-title" }],
            price: [{ selector: "span.custom-price" }],
            images: [{ selector: "img.hero-img", attribute: "src" }],
          },
        },
      },
      { fetchImpl: mockFetch as unknown as typeof fetch },
    );

    expect(result.title).toBe("Sony WH-1000XM5");
    expect(result.price).toBe(64598.39);
    expect(result.currency).toBeNull();
    expect(result.availability).toBeNull();
    expect(result.description).toBeNull();
    expect(result.brand).toBeNull();
    expect(result.sku).toBeNull();
    expect(result.images).toEqual(["https://custom-shop.example.com/images/sony.jpg"]);
  });

  it("blocks disallowed URLs via robots.txt and caches repeat calls", async () => {
    const blockedFetch = vi.fn(async (input: string | URL | Request) => {
      if (String(input).endsWith("/robots.txt")) {
        return new Response("User-agent: *\nDisallow: /checkout/", {
          status: 200,
        });
      }
      return new Response("Should not be called", { status: 200 });
    });

    await expect(
      fetchNormalizedProduct(
        "https://blocked.example.com/checkout/secret",
        { minRequestIntervalMs: 0 },
        { fetchImpl: blockedFetch as unknown as typeof fetch },
      ),
    ).rejects.toBeInstanceOf(RobotsDisallowedError);

    let htmlHits = 0;
    const cachedFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) {
        return new Response("User-agent: *\nAllow: /", { status: 200 });
      }
      htmlHits += 1;
      return new Response(
        `<html><head><meta property="og:title" content="Cached Item" /></head></html>`,
        { status: 200 },
      );
    });

    const first = await fetchNormalizedProduct(
      "https://cache-test.example.com/item-1",
      { minRequestIntervalMs: 0 },
      { fetchImpl: cachedFetch as unknown as typeof fetch },
    );
    const second = await fetchNormalizedProduct(
      "https://cache-test.example.com/item-1",
      { minRequestIntervalMs: 0 },
      { fetchImpl: cachedFetch as unknown as typeof fetch },
    );

    expect(first.title).toBe("Cached Item");
    expect(second).toEqual(first);
    expect(htmlHits).toBe(1);
  });

  it("retries transient 503 responses with exponential backoff", async () => {
    let attempts = 0;
    const retryFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) {
        return new Response("User-agent: *\nAllow: /", { status: 200 });
      }
      attempts += 1;
      if (attempts < 2) {
        return new Response("Service Unavailable", { status: 503 });
      }
      return new Response(
        `<html><head><meta property="og:title" content="Recovered Product" /></head></html>`,
        { status: 200 },
      );
    });

    const result = await fetchNormalizedProduct(
      "https://retry.example.com/item",
      { minRequestIntervalMs: 0, maxRetries: 2 },
      { fetchImpl: retryFetch as unknown as typeof fetch },
    );

    expect(attempts).toBe(2);
    expect(result.title).toBe("Recovered Product");
  });
});
