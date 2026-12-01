import { getPrismaClient } from "@/lib/prisma";
import { ApiError } from "@/server/errors/api-error";

export interface CheckoutCustomerInput {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerCity?: string;
}

export async function createMockOrderTransaction(
  sessionId: string,
  customerInput?: CheckoutCustomerInput,
) {
  const prisma = getPrismaClient();

  return prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { sessionId },
      include: {
        items: {
          include: {
            productVariant: {
              include: {
                product: true,
              },
            },
          },
        },
      },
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
        throw new ApiError(
          "CONFLICT",
          `Product "${product.name}" is no longer available.`,
          409,
        );
      }

      if (item.quantity <= 0 || variant.stockQuantity < item.quantity) {
        throw new ApiError(
          "INSUFFICIENT_STOCK",
          `Insufficient stock for "${product.name}".`,
          409,
        );
      }

      const updated = await tx.productVariant.updateMany({
        where: {
          id: variant.id,
          stockQuantity: { gte: item.quantity },
        },
        data: {
          stockQuantity: { decrement: item.quantity },
        },
      });

      if (updated.count !== 1) {
        throw new ApiError(
          "INSUFFICIENT_STOCK",
          `Insufficient stock for "${product.name}".`,
          409,
        );
      }

      const unitPriceNumber = Number(product.price);
      const unitCents = Math.round(unitPriceNumber * 100);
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

    let customerId: string | undefined;
    if (customerInput?.customerEmail) {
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

    const order = await tx.order.create({
      data: {
        status: "PENDING",
        customerId: customerId ?? null,
        subtotal: subtotalStr,
        total: subtotalStr,
        currency: "ETB",
        items: {
          create: orderItemsData,
        },
        payment: {
          create: {
            customerId: customerId ?? null,
            amount: subtotalStr,
            currency: "ETB",
            status: "PENDING",
            method: "MOCK_CHECKOUT",
          },
        },
      },
      include: {
        items: true,
      },
    });

    await tx.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return order;
  });
}
