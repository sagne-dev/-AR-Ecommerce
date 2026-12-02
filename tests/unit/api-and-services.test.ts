import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { GET as getProductsRoute } from "@/app/api/products/route";
import { POST as postCartItemsRoute } from "@/app/api/cart/items/route";
import { POST as postCheckoutRoute } from "@/app/api/checkout/route";
import { ApiError, handleApiError } from "@/server/errors/api-error";
import {
  addItemToCart,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
  type CartRepositoryPort,
} from "@/server/services/cart.service";
import {
  calculateAuthoritativeTotals,
  processMockCheckout,
  type OrderRepositoryPort,
} from "@/server/services/checkout.service";
import {
  getProductArAssetsBySlug,
  getProductDetailBySlug,
  listProducts,
  type ProductRepositoryPort,
} from "@/server/services/product.service";
import {
  addCartItemSchema,
  updateCartItemSchema,
} from "@/server/validators/cart.validator";
import {
  productListQuerySchema,
  productSlugSchema,
} from "@/server/validators/product.validator";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const OTHER_UUID = "22222222-2222-4222-8222-222222222222";

describe("API Zod validators", () => {
  it("parses valid product query params and applies defaults", () => {
    const parsed = productListQuerySchema.parse({ search: "blazer", page: "2" });
    expect(parsed).toEqual({
      search: "blazer",
      page: 2,
      limit: 12,
      sort: "relevance",
    });
  });

  it("rejects invalid slug, quantity, or non-UUID variant IDs", () => {
    expect(() => productSlugSchema.parse("Bad Slug!")).toThrow();
    expect(() =>
      addCartItemSchema.parse({ productVariantId: "not-a-uuid", quantity: 1 }),
    ).toThrow();
    expect(() =>
      addCartItemSchema.parse({ productVariantId: VALID_UUID, quantity: 0 }),
    ).toThrow();
    expect(() => updateCartItemSchema.parse({ quantity: -1 })).toThrow();
  });
});

describe("handleApiError", () => {
  it("formats ApiError and ZodError without leaking internal details", async () => {
    const apiRes = handleApiError(
      new ApiError("INSUFFICIENT_STOCK", "Out of stock.", 409),
    );
    expect(apiRes.status).toBe(409);
    expect(await apiRes.json()).toEqual({
      error: { code: "INSUFFICIENT_STOCK", message: "Out of stock." },
    });

    const internalRes = handleApiError(
      new Error("FATAL: password authentication failed for user postgres"),
    );
    expect(internalRes.status).toBe(500);
    const body = await internalRes.json();
    expect(body).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected server error occurred.",
      },
    });
  });
});

describe("product.service", () => {
  const mockRepo: ProductRepositoryPort = {
    findProducts: vi.fn(async () => ({
      items: [
        {
          id: VALID_UUID,
          name: "Solene Blazer",
          slug: "solene-blazer",
          description: "Tailored linen blazer",
          price: new Prisma.Decimal("12500.00"),
          compareAtPrice: null,
          gender: "women",
          tryOnSupported: true,
          specifications: {},
          categoryId: OTHER_UUID,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          category: { id: OTHER_UUID, name: "Clothing", slug: "clothing" },
          variants: [],
          assets: [],
        },
      ],
      total: 1,
    })),
    findProductBySlug: vi.fn(async (slug: string) => {
      if (slug !== "solene-blazer") return null;
      return {
        id: VALID_UUID,
        name: "Solene Blazer",
        slug: "solene-blazer",
        description: "Tailored linen blazer",
        price: new Prisma.Decimal("12500.00"),
        compareAtPrice: null,
        gender: "women",
        tryOnSupported: true,
        specifications: {},
        categoryId: OTHER_UUID,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: { id: OTHER_UUID, name: "Clothing", slug: "clothing" },
        variants: [],
        assets: [],
      };
    }),
  };

  it("returns paginated products", async () => {
    const res = await listProducts({ page: "1", limit: "12" }, mockRepo);
    expect(res.data).toHaveLength(1);
    expect(res.data[0]?.price).toBe("12500");
    expect(res.pagination).toEqual({
      page: 1,
      limit: 12,
      total: 1,
      totalPages: 1,
    });
  });

  it("throws 404 when product slug does not exist and returns AR asset fallback", async () => {
    await expect(
      getProductDetailBySlug("missing-product", mockRepo),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });

    const ar = await getProductArAssetsBySlug("solene-blazer", mockRepo);
    expect(ar).toEqual({
      productId: VALID_UUID,
      supported: false,
      model: null,
    });
  });
});

describe("cart.service and checkout.service", () => {
  it("enforces inventory limits and cart ownership", async () => {
    const repo: CartRepositoryPort = {
      findCartBySession: vi.fn(async () => ({
        id: OTHER_UUID,
        userId: null,
        sessionId: "sess-1",
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      })),
      findOrCreateCartBySession: vi.fn(async () => ({
        id: OTHER_UUID,
        userId: null,
        sessionId: "sess-1",
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      })),
      findVariantWithProduct: vi.fn(async () => ({
        id: VALID_UUID,
        productId: OTHER_UUID,
        size: "M",
        color: "Beige",
        sku: "SOLE-BEI-M",
        stockQuantity: 2,
        isActive: true,
        product: {
          id: OTHER_UUID,
          name: "Solene Blazer",
          price: new Prisma.Decimal("199.00"),
          isActive: true,
        },
      })),
      findCartItemById: vi.fn(async () => ({
        id: VALID_UUID,
        cartId: OTHER_UUID,
        productVariantId: VALID_UUID,
        quantity: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        cart: { id: OTHER_UUID, sessionId: "other-session" },
        productVariant: {
          id: VALID_UUID,
          productId: OTHER_UUID,
          size: "M",
          color: "Beige",
          sku: "SOLE-BEI-M",
          stockQuantity: 5,
          isActive: true,
          product: { isActive: true },
        },
      })),
      upsertCartItem: vi.fn(async () => {}),
      updateCartItemQuantityById: vi.fn(async () => {}),
      deleteCartItemById: vi.fn(async () => {}),
      clearCartItems: vi.fn(async () => {}),
    };

    const empty = await getCart(null, repo);
    expect(empty.itemCount).toBe(0);

    await expect(
      addItemToCart("sess-1", { productVariantId: VALID_UUID, quantity: 5 }, repo),
    ).rejects.toMatchObject({ code: "INSUFFICIENT_STOCK", status: 409 });

    await expect(
      updateCartItemQuantity("sess-1", VALID_UUID, { quantity: 2 }, repo),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });

    await expect(
      removeCartItem("sess-1", VALID_UUID, repo),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("calculates authoritative totals and marks checkout as MOCK_CHECKOUT", async () => {
    expect(
      calculateAuthoritativeTotals([
        { unitPrice: "199.00", quantity: 2 },
        { unitPrice: "120.50", quantity: 1 },
      ]),
    ).toEqual({
      subtotal: "518.50",
      total: "518.50",
      currency: "ETB",
    });

    const orderRepo: OrderRepositoryPort = {
      createMockOrderTransaction: vi.fn(async () => ({
        id: VALID_UUID,
        userId: null,
        customerId: null,
        status: "PENDING" as const,
        subtotal: new Prisma.Decimal("199.00"),
        total: new Prisma.Decimal("199.00"),
        currency: "ETB",
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [
          {
            id: OTHER_UUID,
            orderId: VALID_UUID,
            productId: VALID_UUID,
            productVariantId: VALID_UUID,
            productName: "Solene Blazer",
            selectedSize: "M",
            selectedColor: "Beige",
            unitPrice: new Prisma.Decimal("199.00"),
            quantity: 1,
          },
        ],
        customerEmail: "alex@example.com",
        cartId: OTHER_UUID,
        payment: null,
      })),
    };

    await expect(processMockCheckout(null, {}, orderRepo)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    const checkout = await processMockCheckout("sess-1", {}, orderRepo);
    expect(checkout.mode).toBe("MOCK_CHECKOUT");
    expect(checkout.paymentProcessed).toBe(false);
    expect(checkout.order.total).toBe("199");
  });
});

describe("Route Handler validation without live DB", () => {
  it("returns 400 VALIDATION_ERROR on invalid query or JSON bodies", async () => {
    const reqProducts = new NextRequest(
      "http://localhost:3000/api/products?limit=999",
    );
    const resProducts = await getProductsRoute(reqProducts);
    expect(resProducts.status).toBe(400);

    const reqCart = new NextRequest("http://localhost:3000/api/cart/items", {
      method: "POST",
      body: "{invalid-json",
    });
    const resCart = await postCartItemsRoute(reqCart);
    expect(resCart.status).toBe(400);

    const reqCheckout = new NextRequest("http://localhost:3000/api/checkout", {
      method: "POST",
      headers: { "content-length": "10" },
      body: "{bad",
    });
    const resCheckout = await postCheckoutRoute(reqCheckout);
    expect(resCheckout.status).toBe(400);

    const reqUnauthCheckout = new NextRequest("http://localhost:3000/api/checkout?mode=chapa", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "2" },
      body: "{}",
    });
    const resUnauthCheckout = await postCheckoutRoute(reqUnauthCheckout);
    expect(resUnauthCheckout.status).toBe(401);
  });
});
