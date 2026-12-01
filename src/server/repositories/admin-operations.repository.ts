import type { OrderStatus, PaymentStatus } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import { ApiError } from "@/server/errors/api-error";

export async function fetchAdminOverviewRaw() {
  const prisma = getPrismaClient();

  const [totalProducts, totalOrders, registeredCustomers, orders, payments] =
    await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
      prisma.customer.count(),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          customer: { select: { name: true, email: true } },
          payment: { select: { status: true, amount: true } },
        },
      }),
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { name: true, email: true } },
        },
      }),
    ]);

  return {
    totalProducts,
    totalOrders,
    registeredCustomers,
    orders,
    payments,
  };
}

export async function findAllAdminOrders() {
  const prisma = getPrismaClient();

  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      customer: {
        select: { id: true, name: true, email: true, phone: true, city: true },
      },
      items: {
        select: {
          id: true,
          productName: true,
          selectedSize: true,
          selectedColor: true,
          unitPrice: true,
          quantity: true,
        },
      },
      payment: {
        select: {
          id: true,
          status: true,
          amount: true,
          currency: true,
          method: true,
          paidAt: true,
        },
      },
    },
  });
}

export async function updateOrderStatusById(id: string, status: OrderStatus) {
  const prisma = getPrismaClient();

  const existing = await prisma.order.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError("NOT_FOUND", "Order not found.", 404);
  }

  return prisma.order.update({
    where: { id },
    data: { status },
    include: {
      customer: {
        select: { id: true, name: true, email: true, phone: true, city: true },
      },
      items: {
        select: {
          id: true,
          productName: true,
          selectedSize: true,
          selectedColor: true,
          unitPrice: true,
          quantity: true,
        },
      },
      payment: {
        select: {
          id: true,
          status: true,
          amount: true,
          currency: true,
          method: true,
          paidAt: true,
        },
      },
    },
  });
}

export async function findAllAdminPayments() {
  const prisma = getPrismaClient();

  return prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      customer: {
        select: { id: true, name: true, email: true },
      },
      order: {
        select: { id: true, status: true, createdAt: true },
      },
    },
  });
}

export async function updatePaymentStatusById(
  id: string,
  status: PaymentStatus,
) {
  const prisma = getPrismaClient();

  const existing = await prisma.payment.findUnique({
    where: { id },
    select: { id: true, paidAt: true },
  });
  if (!existing) {
    throw new ApiError("NOT_FOUND", "Payment record not found.", 404);
  }

  return prisma.payment.update({
    where: { id },
    data: {
      status,
      paidAt: status === "SUCCEEDED" ? (existing.paidAt ?? new Date()) : null,
    },
    include: {
      customer: {
        select: { id: true, name: true, email: true },
      },
      order: {
        select: { id: true, status: true, createdAt: true },
      },
    },
  });
}

export async function findAllAdminCustomers() {
  const prisma = getPrismaClient();

  return prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      orders: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          total: true,
          currency: true,
          createdAt: true,
          payment: {
            select: { status: true, amount: true },
          },
        },
      },
      payments: {
        select: {
          status: true,
          amount: true,
        },
      },
    },
  });
}
