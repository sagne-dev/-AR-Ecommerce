"use client";

import { useEffect, useMemo, useState } from "react";
import { ProductGrid } from "@/components/products/ProductGrid";
import {
  filterProducts,
  MOCK_PRODUCTS,
} from "@/features/products/data/mock-products";
import type { Product, ProductCategorySlug } from "@/features/products/types";
import { fetchProductsApi } from "@/lib/api-client";

interface ProductCatalogClientProps {
  initialCategory?: ProductCategorySlug | "all";
  initialGender?: "women" | "men" | "all";
  initialSearch?: string;
  initialProducts?: Product[];
  catalogSource?: "database" | "mock";
}

const CATEGORY_TABS: Array<{ label: string; value: ProductCategorySlug | "all" }> = [
  { label: "All", value: "all" },
  { label: "Jackets", value: "jackets" },
  { label: "Hoodies", value: "hoodies" },
  { label: "Clothing", value: "clothing" },
  { label: "Smartphones", value: "smartphones" },
  { label: "Electronics", value: "electronics" },
  { label: "Audio", value: "audio" },
  { label: "Accessories", value: "accessories" },
];

const SIZE_OPTIONS = ["", "XS", "S", "M", "L", "XL", "XXL"];

export function ProductCatalogClient({
  initialCategory = "all",
  initialGender = "all",
  initialSearch = "",
  initialProducts,
  catalogSource = "mock",
}: ProductCatalogClientProps) {
  const [category, setCategory] = useState<ProductCategorySlug | "all">(
    initialCategory,
  );
  const [gender, setGender] = useState<"women" | "men" | "all">(initialGender);
  const [search, setSearch] = useState(initialSearch);
  const [selectedSize, setSelectedSize] = useState("");
  const [sort, setSort] = useState<"relevance" | "price-asc" | "price-desc">(
    "relevance",
  );
  const [apiProducts, setApiProducts] = useState<Product[] | null>(
    initialProducts ?? null,
  );

  useEffect(() => {
    const controller = new AbortController();
    const sortMap = {
      relevance: "relevance",
      "price-asc": "price_asc",
      "price-desc": "price_desc",
    } as const;

    void fetchProductsApi(
      {
        category,
        search: search.trim() || undefined,
        sort: sortMap[sort],
        limit: 200,
      },
      controller.signal,
    )
      .then((res) => {
        if (res.data.length === 0) {
          setApiProducts(catalogSource === "database" ? [] : null);
          return;
        }
        const mapped: Product[] = res.data.map((apiItem) => {
          const fallback = MOCK_PRODUCTS.find((p) => p.slug === apiItem.slug);
          return {
            id: apiItem.id,
            slug: apiItem.slug,
            name: apiItem.name,
            category:
              (apiItem.category.slug as ProductCategorySlug) ?? "clothing",
            categoryLabel: apiItem.category.name,
            gender:
              apiItem.gender === "women" || apiItem.gender === "men"
                ? apiItem.gender
                : (fallback?.gender ?? "unisex"),
            price: Number(apiItem.price),
            compareAtPrice: apiItem.compareAtPrice
              ? Number(apiItem.compareAtPrice)
              : fallback?.compareAtPrice,
            currency: "ETB",
            tryOnSupported:
              apiItem.tryOnSupported ?? fallback?.tryOnSupported ?? true,
            specifications:
              apiItem.specifications ?? fallback?.specifications,
            description: apiItem.description,
            fit: apiItem.specifications?.Fit ?? fallback?.fit ?? "Regular fit.",
            fabric:
              apiItem.specifications?.Material ??
              fallback?.fabric ??
              "Premium natural fibers.",
            care:
              apiItem.specifications?.Care ??
              fallback?.care ??
              "Follow product care label.",
            featured: fallback?.featured ?? true,
            images:
              apiItem.assets.length > 0
                ? apiItem.assets.map((a) => a.url)
                : (fallback?.images ?? ["/images/solene-blazer.jpg"]),
            colors: fallback?.colors ?? [{ name: "Default", hex: "#18181B" }],
            sizes:
              apiItem.variants && apiItem.variants.length > 0
                ? Array.from(
                    new Set(
                      apiItem.variants
                        .map((v) => v.size ?? "Standard")
                        .filter(Boolean),
                    ),
                  )
                : (fallback?.sizes ?? ["Standard"]),
            variants:
              apiItem.variants && apiItem.variants.length > 0
                ? apiItem.variants.map((v) => ({
                    id: v.id,
                    size: v.size ?? "Standard",
                    color: v.color ?? "Default",
                    sku: v.sku,
                    stockQuantity: v.stockQuantity,
                  }))
                : (fallback?.variants ?? []),
          };
        });
        setApiProducts(mapped);
      })
      .catch(() => {
        if (catalogSource !== "database") {
          setApiProducts(null);
        }
      });

    return () => controller.abort();
  }, [catalogSource, category, search, sort]);

  const filteredProducts = useMemo(() => {
    if (apiProducts && gender === "all" && !selectedSize) {
      return apiProducts;
    }
    return filterProducts({
      category,
      gender,
      search,
      size: selectedSize,
      sort,
      products: apiProducts ?? (catalogSource === "database" ? [] : MOCK_PRODUCTS),
    });
  }, [apiProducts, catalogSource, category, gender, search, selectedSize, sort]);

  const hasActiveFilters =
    category !== "all" ||
    gender !== "all" ||
    search.trim() !== "" ||
    selectedSize !== "" ||
    sort !== "relevance";

  function handleClearFilters() {
    setCategory("all");
    setGender("all");
    setSearch("");
    setSelectedSize("");
    setSort("relevance");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
      {/* Centered Pill Search Bar (matching product_catalog.png) */}
      <div className="flex flex-col items-center justify-between gap-4 pb-6 sm:flex-row">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>{filteredProducts.length}</span>
          <span>{filteredProducts.length === 1 ? "item" : "items"}</span>
          {gender !== "all" && (
            <button
              type="button"
              onClick={() => setGender("all")}
              className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-zinc-800 hover:bg-zinc-200"
            >
              {gender} &times;
            </button>
          )}
        </div>

        <div className="relative w-full max-w-md">
          <div className="flex items-center gap-2.5 rounded-full border border-zinc-200 bg-white px-4 py-2 shadow-2xs transition-colors focus-within:border-zinc-900">
            <span className="flex items-center -space-x-1" aria-hidden="true">
              <span className="h-3.5 w-3.5 rounded-full bg-[#3B82F6]" />
              <span className="h-3.5 w-3.5 rounded-full bg-[#B87A4B]" />
            </span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search..."
              aria-label="Search products"
              className="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none sm:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="text-xs text-zinc-400 hover:text-zinc-700"
              >
                &times;
              </button>
            )}
          </div>
        </div>

        <div className="hidden text-xs text-zinc-500 sm:block">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="font-medium text-zinc-800 underline underline-offset-4 hover:text-zinc-600"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs & Sort / Size Controls */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-4 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Product categories"
          className="flex flex-wrap items-center gap-5 sm:gap-7"
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = category === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setCategory(tab.value)}
                className={`border-b-2 pb-2 text-xs font-medium transition-colors sm:text-sm ${
                  isSelected
                    ? "border-zinc-900 text-zinc-900"
                    : "border-transparent text-zinc-500 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-zinc-600">
            <span className="sr-only">Filter by size</span>
            <select
              value={selectedSize}
              onChange={(event) => setSelectedSize(event.target.value)}
              aria-label="Filter by size"
              className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
            >
              {SIZE_OPTIONS.map((size) => (
                <option key={size || "all"} value={size}>
                  {size ? `Size: ${size}` : "All Sizes"}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-xs text-zinc-600">
            <span className="sr-only">Sort products</span>
            <select
              value={sort}
              onChange={(event) =>
                setSort(
                  event.target.value as "relevance" | "price-asc" | "price-desc",
                )
              }
              aria-label="Sort products"
              className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
            >
              <option value="relevance">Relevance</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </label>
        </div>
      </div>

      {/* Product Grid */}
      <div className="mt-8">
        <ProductGrid
          products={filteredProducts}
          emptyMessage="Try adjusting your search query, category, or size filter."
        />
      </div>
    </div>
  );
}
