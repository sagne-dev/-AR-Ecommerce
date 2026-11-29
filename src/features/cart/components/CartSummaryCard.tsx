"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/format";

interface CartSummaryCardProps {
  itemCount: number;
  subtotal: number;
  onClearCart: () => void;
}

export function CartSummaryCard({
  itemCount,
  subtotal,
  onClearCart,
}: CartSummaryCardProps) {
  return (
    <aside
      aria-label="Order summary"
      className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6"
    >
      <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-900">
        Order Summary
      </h2>

      <dl className="mt-5 space-y-3 border-b border-zinc-200 pb-4 text-xs sm:text-sm">
        <div className="flex items-center justify-between text-zinc-600">
          <dt>Items ({itemCount})</dt>
          <dd className="font-medium text-zinc-900">
            {formatPrice(subtotal, "USD")}
          </dd>
        </div>
        <div className="flex items-center justify-between text-zinc-600">
          <dt>Estimated Shipping</dt>
          <dd className="text-zinc-500">
            {subtotal >= 150 ? "Complimentary" : "Calculated at checkout"}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-zinc-900">Subtotal</span>
        <span className="text-base font-semibold text-zinc-900">
          {formatPrice(subtotal, "USD")}
        </span>
      </div>

      <div className="mt-6 space-y-3">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="w-full cursor-not-allowed rounded-full bg-zinc-300 px-6 py-3.5 text-xs font-medium text-zinc-600 sm:text-sm"
        >
          Checkout (Available in Next Milestone)
        </button>

        <Link
          href="/products"
          className="flex w-full items-center justify-center rounded-full border border-zinc-900 bg-white px-6 py-3 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-50 sm:text-sm"
        >
          Continue Shopping
        </Link>

        <button
          type="button"
          onClick={onClearCart}
          className="w-full pt-1 text-center text-xs text-zinc-500 underline underline-offset-4 hover:text-zinc-900"
        >
          Clear Bag
        </button>
      </div>
    </aside>
  );
}
