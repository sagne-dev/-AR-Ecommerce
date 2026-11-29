import { ApiError } from "@/server/errors/api-error";
import * as cartRepository from "@/server/repositories/cart.repository";
import {
  addCartItemSchema,
  cartItemIdSchema,
  updateCartItemSchema,
} from "@/server/validators/cart.validator";

export interface CartRepositoryPort {
  findCartBySession: typeof cartRepository.findCartBySession;
  findOrCreateCartBySession: typeof cartRepository.findOrCreateCartBySession;
  findVariantWithProduct: typeof cartRepository.findVariantWithProduct;
  findCartItemById: typeof cartRepository.findCartItemById;
  upsertCartItem: typeof cartRepository.upsertCartItem;
  updateCartItemQuantityById: typeof cartRepository.updateCartItemQuantityById;
  deleteCartItemById: typeof cartRepository.deleteCartItemById;
  clearCartItems: typeof cartRepository.clearCartItems;
}

type CartWithItems = NonNullable<
  Awaited<ReturnType<typeof cartRepository.findCartBySession>>
>;

export function formatCartResponse(cart: CartWithItems | null) {
  if (!cart) {
    return {
      id: null,
      items: [],
      itemCount: 0,
      subtotal: "0.00",
      currency: "USD",
    };
  }

  let subtotalCents = 0;
  let itemCount = 0;

  const items = cart.items.map((item) => {
    const unitPriceNumber = Number(item.productVariant.product.price);
    const unitCents = Math.round(unitPriceNumber * 100);
    const lineCents = unitCents * item.quantity;

    subtotalCents += lineCents;
    itemCount += item.quantity;

    return {
      id: item.id,
      productVariantId: item.productVariantId,
      productId: item.productVariant.product.id,
      productName: item.productVariant.product.name,
      productSlug: item.productVariant.product.slug,
      size: item.productVariant.size,
      color: item.productVariant.color,
      sku: item.productVariant.sku,
      unitPrice: (unitCents / 100).toFixed(2),
      lineTotal: (lineCents / 100).toFixed(2),
      quantity: item.quantity,
      imageUrl: item.productVariant.product.assets[0]?.url ?? null,
    };
  });

  return {
    id: cart.id,
    items,
    itemCount,
    subtotal: (subtotalCents / 100).toFixed(2),
    currency: "USD",
  };
}

export async function getCart(
  sessionId: string | null,
  repo: CartRepositoryPort = cartRepository,
) {
  if (!sessionId) {
    return formatCartResponse(null);
  }
  const cart = await repo.findCartBySession(sessionId);
  return formatCartResponse(cart);
}

export async function addItemToCart(
  sessionId: string,
  rawBody: unknown,
  repo: CartRepositoryPort = cartRepository,
) {
  const input = addCartItemSchema.parse(rawBody);
  const variant = await repo.findVariantWithProduct(input.productVariantId);

  if (!variant || !variant.isActive || !variant.product.isActive) {
    throw new ApiError("NOT_FOUND", "Product variant is unavailable.", 404);
  }

  const cart = await repo.findOrCreateCartBySession(sessionId);
  const existingItem = cart.items.find(
    (item) => item.productVariantId === input.productVariantId,
  );
  const nextQuantity = (existingItem?.quantity ?? 0) + input.quantity;

  if (nextQuantity > variant.stockQuantity) {
    throw new ApiError(
      "INSUFFICIENT_STOCK",
      "Requested quantity exceeds available inventory.",
      409,
    );
  }

  await repo.upsertCartItem(cart.id, input.productVariantId, nextQuantity);
  const updated = await repo.findCartBySession(sessionId);
  return formatCartResponse(updated);
}

export async function updateCartItemQuantity(
  sessionId: string | null,
  rawCartItemId: string,
  rawBody: unknown,
  repo: CartRepositoryPort = cartRepository,
) {
  if (!sessionId) {
    throw new ApiError("UNAUTHORIZED", "Cart session is required.", 401);
  }

  const cartItemId = cartItemIdSchema.parse(rawCartItemId);
  const input = updateCartItemSchema.parse(rawBody);
  const existingItem = await repo.findCartItemById(cartItemId);

  if (!existingItem) {
    throw new ApiError("NOT_FOUND", "Cart item not found.", 404);
  }

  if (existingItem.cart.sessionId !== sessionId) {
    throw new ApiError("FORBIDDEN", "Access to this cart item is denied.", 403);
  }

  if (
    !existingItem.productVariant.isActive ||
    !existingItem.productVariant.product.isActive
  ) {
    throw new ApiError("CONFLICT", "Product variant is no longer active.", 409);
  }

  if (input.quantity > existingItem.productVariant.stockQuantity) {
    throw new ApiError(
      "INSUFFICIENT_STOCK",
      "Requested quantity exceeds available inventory.",
      409,
    );
  }

  await repo.updateCartItemQuantityById(cartItemId, input.quantity);
  const updated = await repo.findCartBySession(sessionId);
  return formatCartResponse(updated);
}

export async function removeCartItem(
  sessionId: string | null,
  rawCartItemId: string,
  repo: CartRepositoryPort = cartRepository,
) {
  if (!sessionId) {
    throw new ApiError("UNAUTHORIZED", "Cart session is required.", 401);
  }

  const cartItemId = cartItemIdSchema.parse(rawCartItemId);
  const existingItem = await repo.findCartItemById(cartItemId);

  if (!existingItem) {
    throw new ApiError("NOT_FOUND", "Cart item not found.", 404);
  }

  if (existingItem.cart.sessionId !== sessionId) {
    throw new ApiError("FORBIDDEN", "Access to this cart item is denied.", 403);
  }

  await repo.deleteCartItemById(cartItemId);
  const updated = await repo.findCartBySession(sessionId);
  return formatCartResponse(updated);
}

export async function clearCart(
  sessionId: string | null,
  repo: CartRepositoryPort = cartRepository,
) {
  if (!sessionId) {
    return formatCartResponse(null);
  }

  const cart = await repo.findCartBySession(sessionId);
  if (cart) {
    await repo.clearCartItems(cart.id);
  }

  return formatCartResponse(null);
}
