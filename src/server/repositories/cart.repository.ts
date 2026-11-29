import { getPrismaClient } from "@/lib/prisma";

const CART_INCLUDE = {
  items: {
    orderBy: { createdAt: "asc" as const },
    include: {
      productVariant: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              isActive: true,
              assets: {
                where: { type: "PRODUCT_IMAGE" as const, isPrimary: true },
                take: 1,
                select: { url: true },
              },
            },
          },
        },
      },
    },
  },
};

export async function findCartBySession(sessionId: string) {
  const prisma = getPrismaClient();
  return prisma.cart.findUnique({
    where: { sessionId },
    include: CART_INCLUDE,
  });
}

export async function findOrCreateCartBySession(sessionId: string) {
  const prisma = getPrismaClient();
  return prisma.cart.upsert({
    where: { sessionId },
    update: {},
    create: { sessionId },
    include: CART_INCLUDE,
  });
}

export async function findVariantWithProduct(productVariantId: string) {
  const prisma = getPrismaClient();
  return prisma.productVariant.findUnique({
    where: { id: productVariantId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          isActive: true,
        },
      },
    },
  });
}

export async function findCartItemById(cartItemId: string) {
  const prisma = getPrismaClient();
  return prisma.cartItem.findUnique({
    where: { id: cartItemId },
    include: {
      cart: {
        select: { id: true, sessionId: true },
      },
      productVariant: {
        include: {
          product: {
            select: { isActive: true },
          },
        },
      },
    },
  });
}

export async function upsertCartItem(
  cartId: string,
  productVariantId: string,
  quantity: number,
) {
  const prisma = getPrismaClient();
  await prisma.cartItem.upsert({
    where: {
      cartId_productVariantId: {
        cartId,
        productVariantId,
      },
    },
    update: {
      quantity,
    },
    create: {
      cartId,
      productVariantId,
      quantity,
    },
  });
}

export async function updateCartItemQuantityById(
  cartItemId: string,
  quantity: number,
) {
  const prisma = getPrismaClient();
  await prisma.cartItem.update({
    where: { id: cartItemId },
    data: { quantity },
  });
}

export async function deleteCartItemById(cartItemId: string) {
  const prisma = getPrismaClient();
  await prisma.cartItem.delete({
    where: { id: cartItemId },
  });
}

export async function clearCartItems(cartId: string) {
  const prisma = getPrismaClient();
  await prisma.cartItem.deleteMany({
    where: { cartId },
  });
}
