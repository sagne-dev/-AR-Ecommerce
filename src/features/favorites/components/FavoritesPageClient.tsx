"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ProductGrid } from "@/components/products/ProductGrid";
import { useFavorites } from "@/features/favorites/context/FavoritesContext";
import { MOCK_PRODUCTS } from "@/features/products/data/mock-products";

export function FavoritesPageClient() {
  const { favoriteIds, favoriteCount, isHydrated, clearFavorites } =
    useFavorites();

  const favoriteProducts = useMemo(
    () => MOCK_PRODUCTS.filter((product) => favoriteIds.includes(product.id)),
    [favoriteIds],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mb-8 flex flex-col justify-between gap-2 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
            Saved Pieces
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-zinc-900 sm:text-3xl">
            Favorites
          </h1>
        </div>

        {isHydrated && (
          <div className="flex items-center gap-4">
            <p className="text-xs text-zinc-500">
              {favoriteCount} {favoriteCount === 1 ? "item" : "items"}
            </p>
            {favoriteCount > 0 && (
              <button
                type="button"
                onClick={clearFavorites}
                className="text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900"
              >
                Clear Favorites
              </button>
            )}
          </div>
        )}
      </div>

      {!isHydrated ? (
        <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <div className="aspect-[3/4] animate-pulse rounded-xl bg-zinc-100" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      ) : favoriteProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 px-6 py-16 text-center">
          <p className="text-base font-medium text-zinc-900">
            No saved items yet
          </p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-zinc-500 sm:text-sm">
            Tap the heart icon on any garment to save it to your favorites for
            easy comparison or virtual try-on.
          </p>
          <Link
            href="/products"
            className="mt-6 rounded-full bg-[#18181B] px-7 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-zinc-800"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <ProductGrid products={favoriteProducts} />
      )}
    </div>
  );
}
