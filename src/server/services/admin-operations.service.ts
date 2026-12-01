import { z } from "zod";
import * as opsRepo from "@/server/repositories/admin-operations.repository";

const uuidSchema = z.string().uuid("Invalid identifier format.");

export const updateOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED"]),
});

export const updatePaymentStatusSchema = z.object({
  status: z.enum(["PENDING", "SUCCEEDED", "FAILED", "REFUNDED"]),
});

export interface AdminOperationsRepositoryPort {
  fetchAdminOverviewRaw: typeof opsRepo.fetchAdminOverviewRaw;
  findAllAdminOrders: typeof opsRepo.findAllAdminOrders;
  updateOrderStatusById: typeof opsRepo.updateOrderStatusById;
  findAllAdminPayments: typeof opsRepo.findAllAdminPayments;
  updatePaymentStatusById: typeof opsRepo.updatePaymentStatusById;
  findAllAdminCustomers: typeof opsRepo.findAllAdminCustomers;
}

export interface OverviewTrendPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface RecentActivityItem {
  id: string;
  type: "ORDER" | "PAYMENT";
  title: string;
  subtitle: string;
  amount: number;
  status: string;
  timestamp: string;
}

export interface AdminOverviewData {
  totalProducts: number;
  totalOrders: number;
  registeredCustomers: number;
  successfulPayments: number;
  pendingPayments: number;
  totalRevenue: number;
  currency: "ETB";
  trends: OverviewTrendPoint[];
  recentActivities: RecentActivityItem[];
}

export function computeAdminOverview(raw: {
  totalProducts: number;
  totalOrders: number;
  registeredCustomers: number;
  orders: Array<{
    id: string;
    status: string;
    total: { toString(): string };
    createdAt: Date;
    customer: { name: string; email: string } | null;
  }>;
  payments: Array<{
    id: string;
    status: string;
    amount: { toString(): string };
    paidAt: Date | null;
    createdAt: Date;
    customer: { name: string; email: string } | null;
  }>;
}): AdminOverviewData {
  let successfulPayments = 0;
  let pendingPayments = 0;
  let totalRevenueCents = 0;

  for (const payment of raw.payments) {
    const amountCents = Math.round(Number(payment.amount.toString()) * 100);
    if (payment.status === "SUCCEEDED") {
      successfulPayments += 1;
      totalRevenueCents += amountCents;
    } else if (payment.status === "PENDING") {
      pendingPayments += 1;
    }
  }

  // Group real orders and verified payments by YYYY-MM-DD (most recent 7 active days)
  const dayMap = new Map<string, { orders: number; revenueCents: number }>();
  for (const order of raw.orders) {
    const key = order.createdAt.toISOString().slice(0, 10);
    const existing = dayMap.get(key) ?? { orders: 0, revenueCents: 0 };
    existing.orders += 1;
    dayMap.set(key, existing);
  }
  for (const payment of raw.payments) {
    if (payment.status !== "SUCCEEDED") continue;
    const refDate = payment.paidAt ?? payment.createdAt;
    const key = refDate.toISOString().slice(0, 10);
    const existing = dayMap.get(key) ?? { orders: 0, revenueCents: 0 };
    existing.revenueCents += Math.round(Number(payment.amount.toString()) * 100);
    dayMap.set(key, existing);
  }

  const trends: OverviewTrendPoint[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([date, stats]) => ({
      date,
      orders: stats.orders,
      revenue: stats.revenueCents / 100,
    }));

  const recentActivities: RecentActivityItem[] = [
    ...raw.orders.slice(0, 5).map((o) => ({
      id: `order-${o.id}`,
      type: "ORDER" as const,
      title: `Order #${o.id.slice(0, 8)}`,
      subtitle: o.customer?.name ?? o.customer?.email ?? "Guest Checkout",
      amount: Number(o.total.toString()),
      status: o.status,
      timestamp: o.createdAt.toISOString(),
    })),
    ...raw.payments.slice(0, 5).map((p) => ({
      id: `pay-${p.id}`,
      type: "PAYMENT" as const,
      title: `Payment #${p.id.slice(0, 8)}`,
      subtitle: p.customer?.name ?? p.customer?.email ?? "Guest Checkout",
      amount: Number(p.amount.toString()),
      status: p.status,
      timestamp: (p.paidAt ?? p.createdAt).toISOString(),
    })),
  ]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 8);

  return {
    totalProducts: raw.totalProducts,
    totalOrders: raw.totalOrders,
    registeredCustomers: raw.registeredCustomers,
    successfulPayments,
    pendingPayments,
    totalRevenue: totalRevenueCents / 100,
    currency: "ETB",
    trends,
    recentActivities,
  };
}

export async function getAdminOverview(
  repo: AdminOperationsRepositoryPort = opsRepo,
): Promise<AdminOverviewData> {
  const raw = await repo.fetchAdminOverviewRaw();
  return computeAdminOverview(raw);
}

export async function listAdminOrders(
  repo: AdminOperationsRepositoryPort = opsRepo,
) {
  const rows = await repo.findAllAdminOrders();
  return rows.map((order) => ({
    id: order.id,
    status: order.status,
    subtotal: order.subtotal.toString(),
    total: order.total.toString(),
    currency: order.currency,
    customer: order.customer,
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
      unitPrice: item.unitPrice.toString(),
      quantity: item.quantity,
    })),
    payment: order.payment
      ? {
          id: order.payment.id,
          status: order.payment.status,
          amount: order.payment.amount.toString(),
          currency: order.payment.currency,
          method: order.payment.method,
          paidAt: order.payment.paidAt?.toISOString() ?? null,
        }
      : null,
    createdAt: order.createdAt.toISOString(),
  }));
}

export async function updateAdminOrderStatus(
  rawId: string,
  rawBody: unknown,
  repo: AdminOperationsRepositoryPort = opsRepo,
) {
  const id = uuidSchema.parse(rawId);
  const { status } = updateOrderStatusSchema.parse(rawBody);
  const updated = await repo.updateOrderStatusById(id, status);
  return {
    id: updated.id,
    status: updated.status,
    subtotal: updated.subtotal.toString(),
    total: updated.total.toString(),
    currency: updated.currency,
    customer: updated.customer,
    items: updated.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
      unitPrice: item.unitPrice.toString(),
      quantity: item.quantity,
    })),
    payment: updated.payment
      ? {
          id: updated.payment.id,
          status: updated.payment.status,
          amount: updated.payment.amount.toString(),
          currency: updated.payment.currency,
          method: updated.payment.method,
          paidAt: updated.payment.paidAt?.toISOString() ?? null,
        }
      : null,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function listAdminPayments(
  repo: AdminOperationsRepositoryPort = opsRepo,
) {
  const rows = await repo.findAllAdminPayments();
  return rows.map((payment) => ({
    id: payment.id,
    orderId: payment.orderId,
    orderStatus: payment.order.status,
    amount: payment.amount.toString(),
    currency: payment.currency,
    status: payment.status,
    method: payment.method,
    customer: payment.customer,
    paidAt: payment.paidAt?.toISOString() ?? null,
    createdAt: payment.createdAt.toISOString(),
  }));
}

export async function updateAdminPaymentStatus(
  rawId: string,
  rawBody: unknown,
  repo: AdminOperationsRepositoryPort = opsRepo,
) {
  const id = uuidSchema.parse(rawId);
  const { status } = updatePaymentStatusSchema.parse(rawBody);
  const payment = await repo.updatePaymentStatusById(id, status);
  return {
    id: payment.id,
    orderId: payment.orderId,
    orderStatus: payment.order.status,
    amount: payment.amount.toString(),
    currency: payment.currency,
    status: payment.status,
    method: payment.method,
    customer: payment.customer,
    paidAt: payment.paidAt?.toISOString() ?? null,
    createdAt: payment.createdAt.toISOString(),
  };
}

export async function listAdminCustomers(
  repo: AdminOperationsRepositoryPort = opsRepo,
) {
  const rows = await repo.findAllAdminCustomers();
  return rows.map((customer) => {
    const verifiedSpendingCents = customer.payments
      .filter((p) => p.status === "SUCCEEDED")
      .reduce((sum, p) => sum + Math.round(Number(p.amount.toString()) * 100), 0);

    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      city: customer.city,
      orderCount: customer.orders.length,
      totalSpent: verifiedSpendingCents / 100,
      currency: "ETB" as const,
      createdAt: customer.createdAt.toISOString(),
      orders: customer.orders.map((o) => ({
        id: o.id,
        status: o.status,
        total: o.total.toString(),
        currency: o.currency,
        paymentStatus: o.payment?.status ?? "PENDING",
        createdAt: o.createdAt.toISOString(),
      })),
    };
  });
}
