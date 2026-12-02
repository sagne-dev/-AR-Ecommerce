import { NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/customer-auth";
import { findCustomerOrders } from "@/server/repositories/order.repository";
import { handleApiError } from "@/server/errors/api-error";

export async function GET() {
  try {
    const customer = await requireCustomerSession();
    const orders = await findCustomerOrders(customer.customerId);
    return NextResponse.json({ data: orders.map((order) => ({
      id: order.id,
      status: order.status,
      total: order.total.toString(),
      currency: order.currency,
      createdAt: order.createdAt,
      payment: order.payment ? { status: order.payment.status, method: order.payment.method, paidAt: order.payment.paidAt } : null,
      items: order.items.map((item) => ({ name: item.productName, size: item.selectedSize, color: item.selectedColor, unitPrice: item.unitPrice.toString(), quantity: item.quantity })),
    })) });
  } catch (error) {
    return handleApiError(error);
  }
}
