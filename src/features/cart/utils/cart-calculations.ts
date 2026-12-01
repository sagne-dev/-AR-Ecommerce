import type {
  AddToCartInput,
  CartItem,
  CartSummary,
} from "@/features/cart/types";

const MAX_ITEM_QUANTITY = 99;

export function normalizeQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 0;
  const floored = Math.floor(quantity);
  if (floored <= 0) return 0;
  return Math.min(floored, MAX_ITEM_QUANTITY);
}

export function addCartItem(
  items: CartItem[],
  input: AddToCartInput,
): CartItem[] {
  const requestedQty = normalizeQuantity(input.quantity ?? 1);
  if (requestedQty <= 0) {
    return items;
  }

  const existingIndex = items.findIndex(
    (item) => item.variantId === input.variantId,
  );

  if (existingIndex === -1) {
    return [
      ...items,
      {
        productId: input.productId,
        productSlug: input.productSlug,
        productName: input.productName,
        variantId: input.variantId,
        sku: input.sku,
        size: input.size,
        color: input.color,
        unitPrice: input.unitPrice,
        currency: input.currency,
        imageUrl: input.imageUrl,
        quantity: requestedQty,
      },
    ];
  }

  return items.map((item, index) => {
    if (index !== existingIndex) return item;
    return {
      ...item,
      quantity: Math.min(item.quantity + requestedQty, MAX_ITEM_QUANTITY),
    };
  });
}

export function updateCartItemQuantity(
  items: CartItem[],
  variantId: string,
  nextQuantity: number,
): CartItem[] {
  const normalized = normalizeQuantity(nextQuantity);
  if (normalized <= 0) {
    return removeCartItem(items, variantId);
  }

  return items.map((item) =>
    item.variantId === variantId ? { ...item, quantity: normalized } : item,
  );
}

export function removeCartItem(
  items: CartItem[],
  variantId: string,
): CartItem[] {
  return items.filter((item) => item.variantId !== variantId);
}

export function calculateCartItemCount(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function calculateCartSubtotal(items: CartItem[]): number {
  const totalCents = items.reduce((sumCents, item) => {
    const unitCents = Math.round(item.unitPrice * 100);
    return sumCents + unitCents * item.quantity;
  }, 0);

  return totalCents / 100;
}

export function getCartSummary(items: CartItem[]): CartSummary {
  return {
    itemCount: calculateCartItemCount(items),
    subtotal: calculateCartSubtotal(items),
    currency: "ETB",
  };
}
