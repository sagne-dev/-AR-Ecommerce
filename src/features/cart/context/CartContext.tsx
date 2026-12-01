"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { z } from "zod";
import {
  addCartItemApi,
  ApiClientError,
  clearCartApi,
  fetchCartApi,
  removeCartItemApi,
  updateCartItemApi,
  type ApiCartResponse,
} from "@/lib/api-client";
import type { AddToCartInput, CartItem } from "@/features/cart/types";
import {
  addCartItem,
  calculateCartItemCount,
  calculateCartSubtotal,
  removeCartItem,
  updateCartItemQuantity,
} from "@/features/cart/utils/cart-calculations";

const CART_STORAGE_KEY = "virtualfit_cart_v1";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const storedCartItemSchema = z.object({
  serverCartItemId: z.string().optional(),
  productId: z.string().min(1),
  productSlug: z.string().min(1),
  productName: z.string().min(1),
  variantId: z.string().min(1),
  sku: z.string().min(1),
  size: z.string().min(1),
  color: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  currency: z.literal("ETB"),
  imageUrl: z.string().min(1),
  quantity: z.number().int().positive(),
});

const storedCartSchema = z.array(storedCartItemSchema);

export type CartSyncMode = "local" | "api";

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isHydrated: boolean;
  syncMode: CartSyncMode;
  apiError: string | null;
  addItem: (input: AddToCartInput) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  clearApiError: () => void;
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

function mapApiCartItems(apiResponse: ApiCartResponse): CartItem[] {
  return apiResponse.data.items.map((item) => ({
    serverCartItemId: item.id,
    productId: item.productId,
    productSlug: item.productSlug,
    productName: item.productName,
    variantId: item.productVariantId,
    sku: item.sku,
    size: item.size ?? "One Size",
    color: item.color ?? "Default",
    unitPrice: Number(item.unitPrice),
    currency: apiResponse.data.currency,
    imageUrl: item.imageUrl ?? "/images/solene-blazer.jpg",
    quantity: item.quantity,
  }));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [syncMode, setSyncMode] = useState<CartSyncMode>("local");
  const [apiError, setApiError] = useState<string | null>(null);
  const itemsRef = useRef<CartItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    const controller = new AbortController();

    const hydrateTimer = window.setTimeout(() => {
      const stored = readStoredCart();
      setItems((prev) => {
        if (prev.length === 0) return stored;
        return prev.reduce((acc, item) => addCartItem(acc, item), stored);
      });
      setIsHydrated(true);

      void fetchCartApi(controller.signal)
        .then((res) => {
          if (res.data.id !== null) {
            setSyncMode("api");
          }
          if (res.data.items.length > 0) {
            setItems(mapApiCartItems(res));
          }
        })
        .catch(() => {
          // Database unavailable or network aborted — continue cleanly in local mode
        });
    }, 0);

    return () => {
      window.clearTimeout(hydrateTimer);
      controller.abort();
    };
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
    setApiError(null);
    setItems((prev) => addCartItem(prev, input));

    if (UUID_REGEX.test(input.variantId)) {
      void addCartItemApi(input.variantId, input.quantity ?? 1)
        .then((res) => {
          setSyncMode("api");
          setItems(mapApiCartItems(res));
        })
        .catch((err) => {
          if (err instanceof ApiClientError && !err.isUnavailable) {
            setApiError(err.message);
          }
        });
    }
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    setApiError(null);
    const targetItem = itemsRef.current.find((i) => i.variantId === variantId);
    setItems((prev) => updateCartItemQuantity(prev, variantId, quantity));

    if (targetItem?.serverCartItemId) {
      const promise =
        quantity <= 0
          ? removeCartItemApi(targetItem.serverCartItemId)
          : updateCartItemApi(targetItem.serverCartItemId, quantity);

      void promise
        .then((res) => {
          setSyncMode("api");
          setItems(mapApiCartItems(res));
        })
        .catch((err) => {
          if (err instanceof ApiClientError && !err.isUnavailable) {
            setApiError(err.message);
          }
        });
    }
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setApiError(null);
    const targetItem = itemsRef.current.find((i) => i.variantId === variantId);
    setItems((prev) => removeCartItem(prev, variantId));

    if (targetItem?.serverCartItemId) {
      void removeCartItemApi(targetItem.serverCartItemId)
        .then((res) => {
          setSyncMode("api");
          setItems(mapApiCartItems(res));
        })
        .catch((err) => {
          if (err instanceof ApiClientError && !err.isUnavailable) {
            setApiError(err.message);
          }
        });
    }
  }, []);

  const clearCart = useCallback(() => {
    setApiError(null);
    setItems([]);
    if (syncMode === "api") {
      void clearCartApi().catch(() => {
        // Ignore if backend unavailable
      });
    }
  }, [syncMode]);

  const clearApiError = useCallback(() => setApiError(null), []);

  const itemCount = useMemo(() => calculateCartItemCount(items), [items]);
  const subtotal = useMemo(() => calculateCartSubtotal(items), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      isHydrated,
      syncMode,
      apiError,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      clearApiError,
    }),
    [
      items,
      itemCount,
      subtotal,
      isHydrated,
      syncMode,
      apiError,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      clearApiError,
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
