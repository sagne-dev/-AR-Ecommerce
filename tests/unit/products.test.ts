import { describe, expect, it } from "vitest";
import {
  filterProducts,
  getFeaturedProducts,
  getProductBySlug,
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
});
