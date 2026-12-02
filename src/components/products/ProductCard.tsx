"use client";

import Link from "next/link";
import { useFavorites } from "@/features/favorites/context/FavoritesContext";
import type { Product } from "@/features/products/types";
import { TryOnButton } from "@/features/virtual-try-on/components/TryOnButton";
import { formatPrice } from "@/lib/format";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const wishlisted = isFavorite(product.id);
  const primaryImage = product.images[0] ?? "/images/solene-blazer.jpg";

  return (
    <article className="group flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-zinc-100"
      >
        {/* Imported catalog images may be hosted by the product source. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={primaryImage}
          alt={product.name}
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5" aria-label="Available colors">
          {product.colors.map((color) => (
            <span
              key={color.name}
              title={color.name}
              className="h-2.5 w-2.5 rounded-full border border-zinc-300"
              style={{ backgroundColor: color.hex }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className="rounded-full p-1 text-zinc-500 transition-colors hover:text-zinc-900"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill={wishlisted ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
            />
          </svg>
        </button>
      </div>

      <Link
        href={`/products/${product.slug}`}
        className="mt-1 text-xs font-medium text-zinc-900 transition-colors hover:text-zinc-600 sm:text-sm"
      >
        {product.name}
      </Link>

      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-medium text-zinc-900">
            {formatPrice(product.price, product.currency)}
          </span>
          {product.compareAtPrice !== undefined && (
            <span className="text-zinc-400 line-through">
              {formatPrice(product.compareAtPrice, product.currency)}
            </span>
          )}
        </div>

        {product.tryOnSupported && (
          <TryOnButton
            product={{
              slug: product.slug,
              name: product.name,
              imageUrl: primaryImage,
              categoryLabel: product.categoryLabel,
            }}
            variant="card"
          />
        )}
      </div>
    </article>
  );
}
