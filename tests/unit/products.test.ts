import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  filterProducts,
  getFeaturedProducts,
  getProductBySlug,
  MOCK_PRODUCTS,
} from "@/features/products/data/mock-products";
import { formatPrice } from "@/lib/format";

describe("formatPrice", () => {
  it("formats ETB prices consistently", () => {
    expect(formatPrice(12500)).toBe("ETB 12,500.00");
    expect(formatPrice(120.5, "ETB")).toBe("ETB 120.50");
  });
});

describe("mock-products helpers", () => {
  it("returns featured products", () => {
    const featured = getFeaturedProducts();
    expect(featured.length).toBeGreaterThan(0);
    expect(featured.every((p) => p.featured)).toBe(true);
  });

  it("finds a product by slug and checks tryOnSupported", () => {
    const blazer = getProductBySlug("everlane-dream-blazer");
    expect(blazer).toBeDefined();
    expect(blazer?.name).toBe("Everlane The Dream Blazer");
    expect(blazer?.tryOnSupported).toBe(true);
    expect(blazer?.currency).toBe("ETB");

    const phone = getProductBySlug("apple-iphone-16-pro");
    expect(phone).toBeDefined();
    expect(phone?.category).toBe("smartphones");
    expect(phone?.tryOnSupported).toBe(false);
  });

  it("filters by multi-category slug, search query, and sorts by price", () => {
    const smartphones = filterProducts({ category: "smartphones" });
    expect(smartphones.length).toBeGreaterThan(0);
    expect(smartphones.every((p) => p.category === "smartphones")).toBe(true);

    const searchResult = filterProducts({ search: "Dream Blazer" });
    expect(searchResult.map((p) => p.slug)).toEqual(["everlane-dream-blazer"]);

    const sortedAsc = filterProducts({ sort: "price-asc" });
    for (let i = 1; i < sortedAsc.length; i++) {
      expect(sortedAsc[i]!.price).toBeGreaterThanOrEqual(
        sortedAsc[i - 1]!.price,
      );
    }
  });

  it("provides at least 20 real ETB products for every section with unique slugs", () => {
    expect(CATEGORIES).toHaveLength(7);
    const slugs = new Set(MOCK_PRODUCTS.map((p) => p.slug));
    expect(slugs.size).toBe(MOCK_PRODUCTS.length);

    const wearableCategories = new Set(["jackets", "hoodies", "clothing"]);
    for (const category of CATEGORIES) {
      const items = filterProducts({ category: category.slug });
      expect(items.length).toBeGreaterThanOrEqual(20);
      expect(items.every((p) => p.currency === "ETB" && p.price > 0)).toBe(true);
      expect(
        items.every(
          (p) => p.tryOnSupported === wearableCategories.has(category.slug),
        ),
      ).toBe(true);
    }

    const primaryImages = MOCK_PRODUCTS.map((p) => p.images[0]);
    expect(new Set(primaryImages).size).toBe(MOCK_PRODUCTS.length);
    for (const img of primaryImages) {
      expect(img).toBeTruthy();
      expect(
        fs.existsSync(path.join(process.cwd(), "public", img!)),
      ).toBe(true);
    }
  });
});
