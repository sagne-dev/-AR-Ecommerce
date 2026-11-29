"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { z } from "zod";
import type { AddToCartInput, CartItem } from "@/features/cart/types";
import {
  addCartItem,
  calculateCartItemCount,
  calculateCartSubtotal,
  removeCartItem,
  updateCartItemQuantity,
} from "@/features/cart/utils/cart-calculations";

const CART_STORAGE_KEY = "virtualfit_cart_v1";

const storedCartItemSchema = z.object({
  productId: z.string().min(1),
  productSlug: z.string().min(1),
  productName: z.string().min(1),
  variantId: z.string().min(1),
  sku: z.string().min(1),
  size: z.string().min(1),
  color: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  currency: z.literal("USD"),
  imageUrl: z.string().min(1),
  quantity: z.number().int().positive(),
});

const storedCartSchema = z.array(storedCartItemSchema);

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isHydrated: boolean;
  addItem: (input: AddToCartInput) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const validated = storedCartSchema.safeParse(parsed);
    return validated.success ? validated.data : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const hydrateTimer = window.setTimeout(() => {
      const stored = readStoredCart();
      setItems((prev) => {
        if (prev.length === 0) return stored;
        return prev.reduce((acc, item) => addCartItem(acc, item), stored);
      });
      setIsHydrated(true);
    }, 0);

    return () => window.clearTimeout(hydrateTimer);
  }, []);

  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private-browsing write errors
    }
  }, [items, isHydrated]);

  const addItem = useCallback((input: AddToCartInput) => {
    setItems((prev) => addCartItem(prev, input));
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    setItems((prev) => updateCartItemQuantity(prev, variantId, quantity));
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => removeCartItem(prev, variantId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(() => calculateCartItemCount(items), [items]);
  const subtotal = useMemo(() => calculateCartSubtotal(items), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      isHydrated,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      itemCount,
      subtotal,
      isHydrated,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
