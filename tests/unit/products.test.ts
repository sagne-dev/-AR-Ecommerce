import { describe, expect, it } from "vitest";
import {
  filterProducts,
  getFeaturedProducts,
  getProductBySlug,
} from "@/features/products/data/mock-products";
import { formatPrice } from "@/lib/format";

describe("formatPrice", () => {
  it("formats USD prices consistently", () => {
    expect(formatPrice(199)).toBe("$199.00 USD");
    expect(formatPrice(120.5)).toBe("$120.50 USD");
  });
});

describe("mock-products helpers", () => {
  it("returns featured products", () => {
    const featured = getFeaturedProducts();
    expect(featured.length).toBeGreaterThan(0);
    expect(featured.every((p) => p.featured)).toBe(true);
  });

  it("finds a product by slug", () => {
    const blazer = getProductBySlug("solene-blazer");
    expect(blazer).toBeDefined();
    expect(blazer?.name).toBe("Solene Blazer");
  });

  it("filters by category, search query, and sorts by price", () => {
    const jackets = filterProducts({ category: "jackets" });
    expect(jackets.length).toBeGreaterThan(0);
    expect(jackets.every((p) => p.category === "jackets")).toBe(true);

    const searchResult = filterProducts({ search: "Solene" });
    expect(searchResult.map((p) => p.slug)).toEqual(["solene-blazer"]);

    const sortedAsc = filterProducts({ sort: "price-asc" });
    for (let i = 1; i < sortedAsc.length; i++) {
      expect(sortedAsc[i]!.price).toBeGreaterThanOrEqual(
        sortedAsc[i - 1]!.price,
      );
    }
  });
});
