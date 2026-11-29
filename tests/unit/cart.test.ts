import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CartProvider, useCart } from "@/features/cart/context/CartContext";
import type { AddToCartInput } from "@/features/cart/types";
import {
  addCartItem,
  calculateCartItemCount,
  calculateCartSubtotal,
  getCartSummary,
  removeCartItem,
  updateCartItemQuantity,
} from "@/features/cart/utils/cart-calculations";

const SAMPLE_BLAZER: AddToCartInput = {
  productId: "prod-solene-blazer",
  productSlug: "solene-blazer",
  productName: "Solene Blazer",
  variantId: "solene-blazer-beige-m",
  sku: "SOLE-BEI-M",
  size: "M",
  color: "Beige",
  unitPrice: 199,
  currency: "USD",
  imageUrl: "/images/solene-blazer.jpg",
};

const SAMPLE_HOODIE: AddToCartInput = {
  productId: "prod-charcoal-hoodie",
  productSlug: "charcoal-pullover-hoodie",
  productName: "Charcoal Pullover Hoodie",
  variantId: "charcoal-pullover-hoodie-charcoal-l",
  sku: "CHAR-CHA-L",
  size: "L",
  color: "Charcoal",
  unitPrice: 120.5,
  currency: "USD",
  imageUrl: "/images/charcoal-hoodie.jpg",
};

beforeEach(() => {
  window.localStorage.clear();
});

describe("cart-calculations", () => {
  it("adds items and combines duplicate variant additions", () => {
    let items = addCartItem([], SAMPLE_BLAZER);
    expect(items).toHaveLength(1);
    expect(items[0]?.quantity).toBe(1);

    items = addCartItem(items, { ...SAMPLE_BLAZER, quantity: 2 });
    expect(items).toHaveLength(1);
    expect(items[0]?.quantity).toBe(3);

    items = addCartItem(items, SAMPLE_HOODIE);
    expect(items).toHaveLength(2);
  });

  it("ignores invalid, zero, or negative quantities when adding", () => {
    expect(addCartItem([], { ...SAMPLE_BLAZER, quantity: 0 })).toEqual([]);
    expect(addCartItem([], { ...SAMPLE_BLAZER, quantity: -2 })).toEqual([]);
    expect(addCartItem([], { ...SAMPLE_BLAZER, quantity: Number.NaN })).toEqual(
      [],
    );
  });

  it("updates quantities and removes item when quantity becomes zero or negative", () => {
    let items = addCartItem([], SAMPLE_BLAZER);
    items = updateCartItemQuantity(items, SAMPLE_BLAZER.variantId, 4);
    expect(items[0]?.quantity).toBe(4);

    items = updateCartItemQuantity(items, SAMPLE_BLAZER.variantId, 0);
    expect(items).toHaveLength(0);
  });

  it("removes items by variantId", () => {
    let items = addCartItem([], SAMPLE_BLAZER);
    items = addCartItem(items, SAMPLE_HOODIE);
    items = removeCartItem(items, SAMPLE_BLAZER.variantId);
    expect(items).toHaveLength(1);
    expect(items[0]?.variantId).toBe(SAMPLE_HOODIE.variantId);
  });

  it("calculates item count and subtotal without floating-point drift", () => {
    let items = addCartItem([], { ...SAMPLE_BLAZER, quantity: 2 });
    items = addCartItem(items, { ...SAMPLE_HOODIE, quantity: 3 });

    expect(calculateCartItemCount(items)).toBe(5);
    expect(calculateCartSubtotal(items)).toBe(759.5);
    expect(getCartSummary([])).toEqual({
      itemCount: 0,
      subtotal: 0,
      currency: "USD",
    });
  });
});

describe("CartProvider and useCart", () => {
  it("supports adding, updating, removing, and clearing items", async () => {
    const { result } = renderHook(() => useCart(), {
      wrapper: CartProvider,
    });

    await waitFor(() => {
      expect(result.current.isHydrated).toBe(true);
    });

    act(() => {
      result.current.addItem(SAMPLE_BLAZER);
      result.current.addItem(SAMPLE_BLAZER);
    });

    expect(result.current.itemCount).toBe(2);
    expect(result.current.subtotal).toBe(398);

    act(() => {
      result.current.updateQuantity(SAMPLE_BLAZER.variantId, 3);
    });
    expect(result.current.itemCount).toBe(3);
    expect(result.current.subtotal).toBe(597);

    act(() => {
      result.current.removeItem(SAMPLE_BLAZER.variantId);
    });
    expect(result.current.itemCount).toBe(0);

    act(() => {
      result.current.addItem(SAMPLE_HOODIE);
      result.current.clearCart();
    });
    expect(result.current.items).toEqual([]);
  });
});
