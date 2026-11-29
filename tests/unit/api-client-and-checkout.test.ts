import { afterEach, describe, expect, it, vi } from "vitest";
import { checkoutFormSchema } from "@/features/checkout/validators/checkout-form";
import {
  addCartItemApi,
  ApiClientError,
  fetchProductsApi,
  submitMockCheckoutApi,
} from "@/lib/api-client";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("checkoutFormSchema", () => {
  it("validates complete shipping details", () => {
    const parsed = checkoutFormSchema.parse({
      fullName: "Alex Mercer",
      email: "alex@example.com",
      shippingAddress: "123 Atelier Way",
      city: "San Francisco",
      postalCode: "94107",
      customerNote: "Leave at front desk",
    });
    expect(parsed.fullName).toBe("Alex Mercer");
  });

  it("rejects invalid email or missing required fields", () => {
    expect(() =>
      checkoutFormSchema.parse({
        fullName: "A",
        email: "not-an-email",
        shippingAddress: "12",
        city: "",
        postalCode: "1",
      }),
    ).toThrow();
  });
});

describe("api-client", () => {
  it("parses successful product listing responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            data: [],
            pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
          }),
          { status: 200 },
        ),
      ),
    );

    const res = await fetchProductsApi({ category: "jackets" });
    expect(res.pagination.page).toBe(1);
  });

  it("throws ApiClientError with isUnavailable=false on 4xx errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error: {
              code: "INSUFFICIENT_STOCK",
              message: "Requested quantity exceeds available inventory.",
            },
          }),
          { status: 409 },
        ),
      ),
    );

    await expect(
      addCartItemApi("11111111-1111-4111-8111-111111111111", 5),
    ).rejects.toMatchObject({
      name: "ApiClientError",
      code: "INSUFFICIENT_STOCK",
      status: 409,
      isUnavailable: false,
    });
  });

  it("marks 500 responses as isUnavailable=true for graceful offline fallback", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error: {
              code: "INTERNAL_SERVER_ERROR",
              message: "An unexpected server error occurred.",
            },
          }),
          { status: 500 },
        ),
      ),
    );

    try {
      await submitMockCheckoutApi({});
      expect.unreachable("Expected ApiClientError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiClientError);
      expect((error as ApiClientError).isUnavailable).toBe(true);
    }
  });
});
