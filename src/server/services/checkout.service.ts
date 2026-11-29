import { ApiError } from "@/server/errors/api-error";
import * as orderRepository from "@/server/repositories/order.repository";
import { checkoutRequestSchema } from "@/server/validators/checkout.validator";

export interface OrderRepositoryPort {
  createMockOrderTransaction: typeof orderRepository.createMockOrderTransaction;
}

export function calculateAuthoritativeTotals(
  items: Array<{ unitPrice: number | string; quantity: number }>,
): { subtotal: string; total: string; currency: "USD" } {
  const subtotalCents = items.reduce((sum, item) => {
    const unitCents = Math.round(Number(item.unitPrice) * 100);
    return sum + unitCents * item.quantity;
  }, 0);

  const formatted = (subtotalCents / 100).toFixed(2);
  return {
    subtotal: formatted,
    total: formatted,
    currency: "USD",
  };
}

export async function processMockCheckout(
  sessionId: string | null,
  rawBody: unknown = {},
  repo: OrderRepositoryPort = orderRepository,
) {
  if (!sessionId) {
    throw new ApiError("VALIDATION_ERROR", "Your shopping cart is empty.", 400);
  }

  checkoutRequestSchema.parse(rawBody);

  const order = await repo.createMockOrderTransaction(sessionId);

  return {
    mode: "MOCK_CHECKOUT" as const,
    paymentProcessed: false,
    message:
      "Mock order recorded. No real payment has been processed.",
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
