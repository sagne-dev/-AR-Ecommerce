"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/features/cart/context/CartContext";
import { useVirtualTryOn } from "@/features/virtual-try-on/context/VirtualTryOnContext";
import { formatPrice } from "@/lib/format";

export function FloatingCartWidget() {
  const { items, itemCount, subtotal, updateQuantity, removeItem } = useCart();
  const { isExpanded: isTryOnExpanded } = useVirtualTryOn();
  const [isOpen, setIsOpen] = useState(false);

  if (isTryOnExpanded) {
    return null;
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          data-testid="floating-cart-launcher"
          aria-label={`Open Your Cart (${itemCount} items)`}
          className="flex items-center gap-2.5 rounded-full border border-zinc-200 bg-[#18181B] px-4 py-2.5 text-xs font-medium text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-zinc-800"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
            />
          </svg>
          <span>Your Cart</span>
          {itemCount > 0 && (
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-zinc-900">
              {itemCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Your Cart"
      data-testid="floating-cart-widget"
      className="fixed bottom-4 right-4 z-50 flex max-h-[80vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl sm:w-[340px]"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
            Your Cart ({itemCount})
          </p>
          <p className="text-[11px] text-zinc-500">Items you have chosen</p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close Your Cart"
          className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18 18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {items.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-xs font-medium text-zinc-900">
              Your cart is empty
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Choose items from the collection to see them here.
            </p>
            <Link
              href="/products"
              onClick={() => setIsOpen(false)}
              className="mt-4 inline-flex rounded-full bg-[#18181B] px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-white hover:bg-zinc-800"
            >
              Browse Shop
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {items.map((item) => (
              <li
                key={item.variantId}
                className="flex items-start gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    fill
                    sizes="44px"
                    className="object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.productSlug}`}
                    onClick={() => setIsOpen(false)}
                    className="block truncate text-xs font-medium text-zinc-900 hover:underline"
                  >
                    {item.productName}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    {item.size} &bull; {item.color}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-full border border-zinc-200">
                      <button
                        type="button"
                        onClick={() =>
                          void updateQuantity(item.variantId, item.quantity - 1)
                        }
                        aria-label={`Decrease ${item.productName} quantity`}
                        className="px-2 py-0.5 text-xs text-zinc-700 hover:text-zinc-900"
                      >
                        -
                      </button>
                      <span className="px-1.5 text-[11px] font-medium text-zinc-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void updateQuantity(item.variantId, item.quantity + 1)
                        }
                        aria-label={`Increase ${item.productName} quantity`}
                        className="px-2 py-0.5 text-xs text-zinc-700 hover:text-zinc-900"
                      >
                        +
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-900">
                        {formatPrice(
                          (Math.round(item.unitPrice * 100) * item.quantity) /
                            100,
                          item.currency,
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => void removeItem(item.variantId)}
                        aria-label={`Remove ${item.productName}`}
                        className="text-[11px] text-zinc-400 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {items.length > 0 && (
        <div className="border-t border-zinc-200 bg-zinc-50/70 px-4 py-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-600">Subtotal</span>
            <span className="font-semibold text-zinc-900">
              {formatPrice(subtotal, "ETB")}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href="/cart"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center rounded-full border border-zinc-300 bg-white px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-900 hover:bg-zinc-50"
            >
              View Cart
            </Link>
            <Link
              href="/checkout"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center rounded-full bg-[#18181B] px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-white hover:bg-zinc-800"
            >
              Checkout
            </Link>
          </div>
        </div>
      )}
    </aside>
  );
}
