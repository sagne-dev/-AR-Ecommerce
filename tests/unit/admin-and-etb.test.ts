import { describe, expect, it, vi } from "vitest";
import {
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";
import { GET as getAdminProducts, POST as postAdminProduct } from "@/app/api/admin/products/route";
import {
  DELETE as deleteAdminProductRoute,
  PATCH as patchAdminProductRoute,
} from "@/app/api/admin/products/[id]/route";
import {
  createAdminProduct,
  deleteAdminProduct,
  updateAdminProduct,
  type AdminProductRepositoryPort,
} from "@/server/services/admin-product.service";
import { adminProductCreateSchema } from "@/server/validators/admin-product.validator";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

const TEST_SECRET = "0123456789abcdef0123456789abcdef";

describe("Admin authentication & signed session tokens", () => {
  it("verifies admin credentials with constant-time comparison", () => {
    const env = {
      ADMIN_EMAIL: "admin@virtualfit.et",
      ADMIN_PASSWORD: "super-secure-password",
    };

    expect(
      verifyAdminCredentials("ADMIN@virtualfit.et ", "super-secure-password", env),
    ).toBe(true);
    expect(
      verifyAdminCredentials("admin@virtualfit.et", "wrong-password", env),
    ).toBe(false);
    expect(
      verifyAdminCredentials("other@virtualfit.et", "super-secure-password", env),
    ).toBe(false);
  });

  it("creates and verifies signed admin tokens and rejects tampered or expired tokens", () => {
    const now = 1_700_000_000;
    const token = createAdminSessionToken("admin@virtualfit.et", TEST_SECRET, now);

    const verified = verifyAdminSessionToken(token, TEST_SECRET, now + 60);
    expect(verified?.email).toBe("admin@virtualfit.et");

    const tampered = `${token}x`;
    expect(verifyAdminSessionToken(tampered, TEST_SECRET, now + 60)).toBeNull();

    const expired = verifyAdminSessionToken(
      token,
      TEST_SECRET,
      now + 60 * 60 * 13,
    );
    expect(expired).toBeNull();
  });
});

describe("Unauthorized /api/admin/* protection", () => {
  it("returns 401 Unauthorized on all admin product endpoints without a session cookie", async () => {
    const getRes = await getAdminProducts(
      new Request("http://localhost:3000/api/admin/products"),
    );
    expect(getRes.status).toBe(401);

    const postRes = await postAdminProduct(
      new Request("http://localhost:3000/api/admin/products", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    );
    expect(postRes.status).toBe(401);

    const patchRes = await patchAdminProductRoute(
      new Request("http://localhost:3000/api/admin/products/123", {
        method: "PATCH",
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: "123" }) },
    );
    expect(patchRes.status).toBe(401);

    const deleteRes = await deleteAdminProductRoute(
      new Request("http://localhost:3000/api/admin/products/123", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "123" }) },
    );
    expect(deleteRes.status).toBe(401);
  });
});

describe("Admin product CRUD validation and service layer", () => {
  it("validates multi-category product creation payloads in ETB", () => {
    const valid = adminProductCreateSchema.parse({
      name: "Aether Phone 16 Pro",
      categorySlug: "smartphones",
      description: "Flagship OLED smartphone unlocked for Ethiopian networks.",
      price: 94500,
      tryOnSupported: false,
      imageUrl: "/images/smartphone-pro.svg",
      variants: [{ size: "256GB", color: "Obsidian", stockQuantity: 8 }],
    });

    expect(valid.categorySlug).toBe("smartphones");
    expect(valid.tryOnSupported).toBe(false);
    expect(valid.price).toBe(94500);

    expect(() =>
      adminProductCreateSchema.parse({
        name: "Bad",
        categorySlug: "invalid-cat",
        description: "Too short",
        price: -100,
        imageUrl: "ftp://bad.example.com/a.jpg",
        variants: [],
      }),
    ).toThrow();
  });

  it("creates, updates, and deletes products through the repository port", async () => {
    const now = new Date();
    const productId = "11111111-1111-4111-8111-111111111111";
    const mockRecord = {
      id: productId,
      name: "Studio ANC Wireless Headphones",
      slug: "studio-anc-wireless-headphones",
      description: "Reference-grade wireless ANC headphones.",
      price: "19500.00" as unknown as never,
      compareAtPrice: null,
      gender: "unisex",
      tryOnSupported: false,
      specifications: { Battery: "40 hours" },
      categoryId: "22222222-2222-4222-8222-222222222222",
      isActive: true,
      createdAt: now,
      updatedAt: now,
      category: {
        id: "22222222-2222-4222-8222-222222222222",
        name: "Audio",
        slug: "audio",
      },
      variants: [
        {
          id: "33333333-3333-4333-8333-333333333333",
          productId,
          size: "Standard",
          color: "Matte Black",
          sku: "STUDIO-BLK-STD",
          stockQuantity: 15,
          isActive: true,
        },
      ],
      assets: [
        {
          id: "44444444-4444-4444-8444-444444444444",
          productId,
          type: "PRODUCT_IMAGE" as const,
          url: "/images/studio-headphones.svg",
          isPrimary: true,
          metadata: null,
          createdAt: now,
        },
      ],
    };

    const repo: AdminProductRepositoryPort = {
      findAllAdminProducts: vi.fn(async () => [mockRecord]),
      createAdminProductRecord: vi.fn(async () => mockRecord),
      updateAdminProductRecord: vi.fn(async () => ({
        ...mockRecord,
        price: "21000.00" as unknown as never,
      })),
      deleteAdminProductRecord: vi.fn(async () => ({
        id: productId,
        name: mockRecord.name,
      })),
    };

    const created = await createAdminProduct(
      {
        name: "Studio ANC Wireless Headphones",
        categorySlug: "audio",
        description: "Reference-grade wireless ANC headphones.",
        price: 19500,
        tryOnSupported: false,
        imageUrl: "/images/studio-headphones.svg",
        variants: [{ size: "Standard", color: "Matte Black", stockQuantity: 15 }],
      },
      repo,
    );
    expect(created.currency).toBe("ETB");
    expect(created.tryOnSupported).toBe(false);
    expect(created.totalStock).toBe(15);

    const updated = await updateAdminProduct(productId, { price: 21000 }, repo);
    expect(updated.price).toBe("21000.00");

    const deleted = await deleteAdminProduct(productId, repo);
    expect(deleted.id).toBe(productId);
  });
});
