import { ApiError } from "@/server/errors/api-error";
import * as orderRepository from "@/server/repositories/order.repository";
import { checkoutRequestSchema } from "@/server/validators/checkout.validator";
import { initializeChapaPayment } from "@/server/services/chapa.service";

export interface OrderRepositoryPort {
  createMockOrderTransaction: (sessionId: string, customerInput?: orderRepository.CheckoutCustomerInput) => Promise<{
    id: string;
    status: string;
    subtotal: { toString(): string };
    total: { toString(): string };
    currency: string;
    createdAt: Date;
    items: Array<{
      id: string;
      productId: string | null;
      productVariantId: string | null;
      productName: string;
      selectedSize: string | null;
      selectedColor: string | null;
      unitPrice: { toString(): string };
      quantity: number;
    }>;
  }>;
}

export function calculateAuthoritativeTotals(
  items: Array<{ unitPrice: number | string; quantity: number }>,
): { subtotal: string; total: string; currency: "ETB" } {
  const subtotalCents = items.reduce((sum, item) => sum + Math.round(Number(item.unitPrice) * 100) * item.quantity, 0);
  const formatted = (subtotalCents / 100).toFixed(2);
  return { subtotal: formatted, total: formatted, currency: "ETB" };
}

export async function processMockCheckout(
  sessionId: string | null,
  rawBody: unknown = {},
  repo: OrderRepositoryPort = orderRepository,
  authenticatedCustomer?: { customerId: string; email: string; name: string },
) {
  if (!sessionId) throw new ApiError("VALIDATION_ERROR", "Your shopping cart is empty.", 400);
  const parsed = checkoutRequestSchema.parse(rawBody);
  const order = await repo.createMockOrderTransaction(sessionId, {
    customerId: authenticatedCustomer?.customerId,
    customerName: parsed.customerName ?? authenticatedCustomer?.name,
    customerEmail: parsed.customerEmail ?? authenticatedCustomer?.email,
    customerPhone: parsed.customerPhone,
    customerCity: parsed.customerCity,
  });
  return {
    mode: "MOCK_CHECKOUT" as const,
    paymentProcessed: false,
    message: "Mock order recorded. No real payment has been processed.",
    order: {
      id: order.id,
      status: order.status,
      subtotal: order.subtotal.toString(),
      total: order.total.toString(),
      currency: order.currency,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productVariantId: item.productVariantId,
        productName: item.productName,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        unitPrice: item.unitPrice.toString(),
        quantity: item.quantity,
      })),
    },
  };
}

export async function processChapaCheckout(
  sessionId: string | null,
  rawBody: unknown = {},
  authenticatedCustomer?: { customerId: string; email: string; name: string },
) {
  if (!sessionId) throw new ApiError("VALIDATION_ERROR", "Your shopping cart is empty.", 400);
  const parsed = checkoutRequestSchema.parse(rawBody);
  const customerEmail = authenticatedCustomer?.email ?? parsed.customerEmail;
  const customerName = parsed.customerName ?? authenticatedCustomer?.name;
  if (!customerEmail || !customerName) {
    throw new ApiError("VALIDATION_ERROR", "Name and email are required for Chapa checkout.", 400);
  }
  const order = await orderRepository.createChapaOrderTransaction(sessionId, {
    customerId: authenticatedCustomer?.customerId,
    customerName,
    customerEmail,
    customerPhone: parsed.customerPhone,
    customerCity: parsed.customerCity,
  });

  try {
    const checkout = await initializeChapaPayment({
      amount: order.total.toString(),
      email: customerEmail,
      firstName: customerName.split(/\s+/)[0] ?? customerName,
      phone: parsed.customerPhone,
      txRef: `virtualfit-${order.id}`,
    });
    return { checkoutUrl: checkout.checkoutUrl, txRef: checkout.txRef, orderId: order.id };
  } catch (error) {
    const prisma = (await import("@/lib/prisma")).getPrismaClient();
    await prisma.$transaction([
      prisma.payment.update({ where: { orderId: order.id }, data: { status: "FAILED" } }),
      prisma.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } }),
    ]);
    throw error;
  }
}
