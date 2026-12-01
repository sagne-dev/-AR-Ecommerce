// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { GET as getCustomersRoute } from "@/app/api/admin/customers/route";
import { GET as getOrdersRoute } from "@/app/api/admin/orders/route";
import { PATCH as patchOrderRoute } from "@/app/api/admin/orders/[id]/route";
import { GET as getOverviewRoute } from "@/app/api/admin/overview/route";
import { GET as getPaymentsRoute } from "@/app/api/admin/payments/route";
import { PATCH as patchPaymentRoute } from "@/app/api/admin/payments/[id]/route";
import { POST as postUploadRoute } from "@/app/api/admin/upload/route";
import { getCategoryFormProfile } from "@/features/admin/config/category-fields";
import {
  computeAdminOverview,
  updateAdminOrderStatus,
  updateAdminPaymentStatus,
  type AdminOperationsRepositoryPort,
} from "@/server/services/admin-operations.service";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Admin operations authorization", () => {
  it("returns 401 Unauthorized on overview, orders, payments, and customers routes without session", async () => {
    expect((await getOverviewRoute()).status).toBe(401);
    expect((await getOrdersRoute()).status).toBe(401);
    expect(
      (
        await patchOrderRoute(
          new Request("http://localhost:3000/api/admin/orders/123", {
            method: "PATCH",
            body: JSON.stringify({ status: "CONFIRMED" }),
          }),
          { params: Promise.resolve({ id: "123" }) },
        )
      ).status,
    ).toBe(401);
    expect((await getPaymentsRoute()).status).toBe(401);
    expect(
      (
        await patchPaymentRoute(
          new Request("http://localhost:3000/api/admin/payments/123", {
            method: "PATCH",
            body: JSON.stringify({ status: "SUCCEEDED" }),
          }),
          { params: Promise.resolve({ id: "123" }) },
        )
      ).status,
    ).toBe(401);
    expect((await getCustomersRoute()).status).toBe(401);
    expect(
      (
        await postUploadRoute(
          new Request("http://localhost:3000/api/admin/upload", {
            method: "POST",
          }),
        )
      ).status,
    ).toBe(401);
  });
});

describe("Dynamic category form profiles", () => {
  it("provides category-specific required fields and tryOn defaults", () => {
    const phoneProfile = getCategoryFormProfile("smartphones");
    expect(phoneProfile.tryOnDefault).toBe(false);
    expect(phoneProfile.fields.map((f) => f.key)).toEqual([
      "Brand",
      "Display",
      "Chipset",
      "Camera",
      "Battery",
    ]);

    const jacketProfile = getCategoryFormProfile("jackets");
    expect(jacketProfile.tryOnDefault).toBe(true);
    expect(jacketProfile.fields.map((f) => f.key)).toEqual([
      "Brand",
      "Material",
      "Fit",
      "Care",
    ]);
  });
});

describe("computeAdminOverview", () => {
  it("calculates verified revenue strictly from SUCCEEDED payments and builds real trends", () => {
    const day1 = new Date("2026-11-28T10:00:00.000Z");
    const day2 = new Date("2026-11-29T12:00:00.000Z");

    const overview = computeAdminOverview({
      totalProducts: 140,
      totalOrders: 3,
      registeredCustomers: 2,
      orders: [
        {
          id: "order-1",
          status: "CONFIRMED",
          total: "27132.00",
          createdAt: day1,
          customer: { name: "Abebe Bikila", email: "abebe@example.com" },
        },
        {
          id: "order-2",
          status: "PENDING",
          total: "19057.00",
          createdAt: day2,
          customer: { name: "Tirunesh Dibaba", email: "tirunesh@example.com" },
        },
        {
          id: "order-3",
          status: "CANCELLED",
          total: "8058.85",
          createdAt: day2,
          customer: null,
        },
      ],
      payments: [
        {
          id: "pay-1",
          status: "SUCCEEDED",
          amount: "27132.00",
          paidAt: day1,
          createdAt: day1,
          customer: { name: "Abebe Bikila", email: "abebe@example.com" },
        },
        {
          id: "pay-2",
          status: "PENDING",
          amount: "19057.00",
          paidAt: null,
          createdAt: day2,
          customer: { name: "Tirunesh Dibaba", email: "tirunesh@example.com" },
        },
        {
          id: "pay-3",
          status: "FAILED",
          amount: "8058.85",
          paidAt: null,
          createdAt: day2,
          customer: null,
        },
      ],
    });

    expect(overview.currency).toBe("ETB");
    expect(overview.totalProducts).toBe(140);
    expect(overview.totalOrders).toBe(3);
    expect(overview.registeredCustomers).toBe(2);
    expect(overview.successfulPayments).toBe(1);
    expect(overview.pendingPayments).toBe(1);
    expect(overview.totalRevenue).toBe(27132);
    expect(overview.trends).toEqual([
      { date: "2026-11-28", orders: 1, revenue: 27132 },
      { date: "2026-11-29", orders: 2, revenue: 0 },
    ]);
    expect(overview.recentActivities.length).toBeGreaterThan(0);
  });
});

describe("Order & Payment status updates", () => {
  it("validates order and payment status transitions through repository port", async () => {
    const now = new Date();
    const repo: AdminOperationsRepositoryPort = {
      fetchAdminOverviewRaw: vi.fn(),
      findAllAdminOrders: vi.fn(),
      updateOrderStatusById: vi.fn(async (id, status) => ({
        id,
        userId: null,
        customerId: null,
        status,
        subtotal: "27132.00" as unknown as never,
        total: "27132.00" as unknown as never,
        currency: "ETB",
        createdAt: now,
        updatedAt: now,
        customer: null,
        items: [],
        payment: null,
      })),
      findAllAdminPayments: vi.fn(),
      updatePaymentStatusById: vi.fn(async (id, status) => ({
        id,
        orderId: VALID_UUID,
        customerId: null,
        amount: "27132.00" as unknown as never,
        currency: "ETB",
        status,
        method: "MOCK_CHECKOUT",
        paidAt: status === "SUCCEEDED" ? now : null,
        createdAt: now,
        updatedAt: now,
        customer: null,
        order: { id: VALID_UUID, status: "CONFIRMED" as const, createdAt: now },
      })),
      findAllAdminCustomers: vi.fn(),
    };

    const orderRes = await updateAdminOrderStatus(
      VALID_UUID,
      { status: "CONFIRMED" },
      repo,
    );
    expect(orderRes.status).toBe("CONFIRMED");

    const payRes = await updateAdminPaymentStatus(
      VALID_UUID,
      { status: "SUCCEEDED" },
      repo,
    );
    expect(payRes.status).toBe("SUCCEEDED");
    expect(payRes.paidAt).toBe(now.toISOString());

    await expect(
      updateAdminOrderStatus(VALID_UUID, { status: "INVALID" }, repo),
    ).rejects.toThrow();
  });
});
