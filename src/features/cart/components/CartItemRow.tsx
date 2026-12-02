"use client";

import Link from "next/link";
import type { CartItem } from "@/features/cart/types";
import { formatPrice } from "@/lib/format";

interface CartItemRowProps {
  item: CartItem;
  onUpdateQuantity: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
}

export function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove,
}: CartItemRowProps) {
  const lineTotal = (Math.round(item.unitPrice * 100) * item.quantity) / 100;

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex items-start gap-4">
        <Link
          href={`/products/${item.productSlug}`}
          className="relative h-28 w-22 shrink-0 overflow-hidden rounded-xl bg-zinc-100"
        >
          {/* Imported catalog images may be hosted by the product source. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.imageUrl}
            alt={item.productName}
            className="h-full w-full object-cover object-top"
          />
        </Link>

        <div className="space-y-1">
          <Link
            href={`/products/${item.productSlug}`}
            className="text-sm font-medium text-zinc-900 hover:text-zinc-600"
          >
            {item.productName}
          </Link>
          <p className="text-xs text-zinc-500">
            Size: <span className="font-medium text-zinc-800">{item.size}</span>{" "}
            &bull; Colour:{" "}
            <span className="font-medium text-zinc-800">{item.color}</span>
          </p>
          <p className="text-xs text-zinc-500">
            Unit price: {formatPrice(item.unitPrice, item.currency)}
          </p>
          <button
            type="button"
            onClick={() => onRemove(item.variantId)}
            aria-label={`Remove ${item.productName} (${item.size}, ${item.color})`}
            className="pt-1 text-xs font-medium text-zinc-500 underline underline-offset-4 transition-colors hover:text-zinc-900"
          >
            Remove
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-6 border-t border-zinc-100 pt-3 sm:border-t-0 sm:pt-0">
        {/* Quantity Stepper */}
        <div
          className="inline-flex items-center rounded-full border border-zinc-200 bg-white"
          role="group"
          aria-label={`Quantity for ${item.productName}`}
        >
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.variantId, item.quantity - 1)}
            aria-label={`Decrease quantity of ${item.productName}`}
            className="flex h-8 w-8 items-center justify-center rounded-l-full text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            &minus;
          </button>
          <span
            aria-live="polite"
            className="min-w-[2rem] text-center text-xs font-medium text-zinc-900"
          >
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.variantId, item.quantity + 1)}
            aria-label={`Increase quantity of ${item.productName}`}
            className="flex h-8 w-8 items-center justify-center rounded-r-full text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            +
          </button>
        </div>

        <p className="min-w-[6.5rem] text-right text-sm font-semibold text-zinc-900">
          {formatPrice(lineTotal, item.currency)}
        </p>
      </div>
    </article>
  );
}
