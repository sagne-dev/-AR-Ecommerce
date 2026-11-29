"use client";

import Link from "next/link";
import { CartItemRow } from "@/features/cart/components/CartItemRow";
import { CartSummaryCard } from "@/features/cart/components/CartSummaryCard";
import { useCart } from "@/features/cart/context/CartContext";

export function CartPageClient() {
  const {
    items,
    itemCount,
    subtotal,
    isHydrated,
    apiError,
    updateQuantity,
    removeItem,
    clearCart,
    clearApiError,
  } = useCart();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {apiError && (
        <div
          role="alert"
          className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <span>{apiError}</span>
          <button
            type="button"
            onClick={clearApiError}
            className="font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="mb-8 flex flex-col justify-between gap-2 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
            Your Selection
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-zinc-900 sm:text-3xl">
            Shopping Bag
          </h1>
        </div>
        {isHydrated && (
          <p className="text-xs text-zinc-500">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
        )}
      </div>

      {!isHydrated ? (
        <div className="space-y-4">
          <div className="h-32 animate-pulse rounded-2xl bg-zinc-100" />
          <div className="h-32 animate-pulse rounded-2xl bg-zinc-100" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 px-6 py-16 text-center">
          <p className="text-base font-medium text-zinc-900">
            Your shopping bag is empty
          </p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-zinc-500 sm:text-sm">
            Explore our latest coats, blazers, and everyday essentials to add
            items to your bag.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products"
              className="rounded-full bg-[#18181B] px-7 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-zinc-800"
            >
              Browse Collection
            </Link>
            <Link
              href="/try-on"
              className="rounded-full border border-zinc-900 bg-white px-7 py-3 text-xs font-medium uppercase tracking-[0.14em] text-zinc-900 transition-colors hover:bg-zinc-50"
            >
              Virtual Try-On
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <CartItemRow
                key={item.variantId}
                item={item}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </div>

          <div className="lg:col-span-4">
            <CartSummaryCard
              itemCount={itemCount}
              subtotal={subtotal}
              onClearCart={clearCart}
            />
          </div>
        </div>
      )}
    </div>
  );
}
