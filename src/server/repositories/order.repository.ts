import { getPrismaClient } from "@/lib/prisma";
import { ApiError } from "@/server/errors/api-error";

export interface CheckoutCustomerInput {
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerCity?: string;
}

export async function createMockOrderTransaction(
  sessionId: string,
  customerInput?: CheckoutCustomerInput,
) {
  return createOrderTransaction(sessionId, customerInput, "MOCK_CHECKOUT");
}

export async function createChapaOrderTransaction(
  sessionId: string,
  customerInput?: CheckoutCustomerInput,
) {
  return createOrderTransaction(sessionId, customerInput, "CHAPA");
}

async function createOrderTransaction(
  sessionId: string,
  customerInput: CheckoutCustomerInput | undefined,
  method: "MOCK_CHECKOUT" | "CHAPA",
) {
  const prisma = getPrismaClient();

  return prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { sessionId },
      include: { items: { include: { productVariant: { include: { product: true } } } } },
    });
    if (!cart || cart.items.length === 0) {
      throw new ApiError("VALIDATION_ERROR", "Your shopping cart is empty.", 400);
    }

    let subtotalCents = 0;
    const orderItemsData: Array<{
      productId: string;
      productVariantId: string;
      productName: string;
      selectedSize: string | null;
      selectedColor: string | null;
      unitPrice: string;
      quantity: number;
    }> = [];

    for (const item of cart.items) {
      const variant = item.productVariant;
      const product = variant.product;
      if (!product.isActive || !variant.isActive) {
        throw new ApiError("CONFLICT", `Product "${product.name}" is no longer available.`, 409);
      }
      if (item.quantity <= 0 || variant.stockQuantity < item.quantity) {
        throw new ApiError("INSUFFICIENT_STOCK", `Insufficient stock for "${product.name}".`, 409);
      }
      const unitCents = Math.round(Number(product.price) * 100);
      subtotalCents += unitCents * item.quantity;
      orderItemsData.push({
        productId: product.id,
        productVariantId: variant.id,
        productName: product.name,
        selectedSize: variant.size,
        selectedColor: variant.color,
        unitPrice: (unitCents / 100).toFixed(2),
        quantity: item.quantity,
      });
    }

    const subtotalStr = (subtotalCents / 100).toFixed(2);
    let customerId: string | undefined = customerInput?.customerId;
    if (customerId) {
      if (customerInput?.customerPhone || customerInput?.customerName) {
        await tx.customer.updateMany({
          where: { id: customerId },
          data: {
            ...(customerInput.customerName ? { name: customerInput.customerName } : {}),
            ...(customerInput.customerPhone ? { phone: customerInput.customerPhone } : {}),
          },
        });
      }
    } else if (customerInput?.customerEmail) {
      const customer = await tx.customer.upsert({
        where: { email: customerInput.customerEmail.toLowerCase() },
        update: {
          name: customerInput.customerName ?? "Guest Customer",
          phone: customerInput.customerPhone ?? null,
          city: customerInput.customerCity ?? null,
        },
        create: {
          name: customerInput.customerName ?? "Guest Customer",
          email: customerInput.customerEmail.toLowerCase(),
          phone: customerInput.customerPhone ?? null,
          city: customerInput.customerCity ?? null,
        },
      });
      customerId = customer.id;
    }

    if (method === "MOCK_CHECKOUT") {
      for (const item of cart.items) {
        const updated = await tx.productVariant.updateMany({
          where: { id: item.productVariantId, stockQuantity: { gte: item.quantity } },
          data: { stockQuantity: { decrement: item.quantity } },
        });
        if (updated.count !== 1) {
          throw new ApiError("INSUFFICIENT_STOCK", `Insufficient stock for "${item.productVariant.product.name}".`, 409);
        }
      }
    }

    const order = await tx.order.create({
      data: {
        status: "PENDING",
        customerId: customerId ?? null,
        subtotal: subtotalStr,
        total: subtotalStr,
        currency: "ETB",
        items: { create: orderItemsData },
        payment: {
          create: {
            customerId: customerId ?? null,
            amount: subtotalStr,
            currency: "ETB",
            status: "PENDING",
            method,
          },
        },
      },
      include: { items: true, payment: true },
    });
    return { ...order, customerEmail: customerInput?.customerEmail ?? null, cartId: cart.id };
  });
}

export async function finalizeChapaPayment(txRef: string, succeeded: boolean) {
  const prisma = getPrismaClient();
  const orderId = txRef.replace(/^virtualfit-/, "");
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
    throw new ApiError("VALIDATION_ERROR", "Invalid transaction reference.", 400);
  }

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { orderId }, include: { order: true } });
    if (!payment || payment.method !== "CHAPA") {
      throw new ApiError("NOT_FOUND", "Payment record not found.", 404);
    }
    if (payment.status === "SUCCEEDED") return { updated: false, order: payment.order };

    if (succeeded) {
      const orderItems = await tx.orderItem.findMany({ where: { orderId }, select: { productVariantId: true, quantity: true } });
      for (const item of orderItems) {
        if (!item.productVariantId) continue;
        const changed = await tx.productVariant.updateMany({
          where: { id: item.productVariantId, stockQuantity: { gte: item.quantity } },
          data: { stockQuantity: { decrement: item.quantity } },
        });
        if (changed.count !== 1) throw new ApiError("INSUFFICIENT_STOCK", "Stock changed before payment confirmation; contact support.", 409);
      }
    }

    await tx.payment.update({ where: { id: payment.id }, data: { status: succeeded ? "SUCCEEDED" : "FAILED", paidAt: succeeded ? new Date() : null } });
    const order = await tx.order.update({ where: { id: orderId }, data: { status: succeeded ? "CONFIRMED" : "CANCELLED" }, include: { customer: true, items: true } });
    return { updated: true, order };
  });
}

export async function findCustomerOrders(customerId: string) {
  return getPrismaClient().order.findMany({
    where: { customerId },
    orderBy: { createdAt: "desc" },
    include: { items: true, payment: { select: { status: true, method: true, paidAt: true } } },
  });
}
