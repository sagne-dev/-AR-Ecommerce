import { NextResponse } from "next/server";
import { getCartSessionId } from "@/server/auth/cart-session";
import { finalizeChapaPayment } from "@/server/repositories/order.repository";
import { verifyChapaPayment } from "@/server/services/chapa.service";
import { sendOrderEmail, sendOrderSms } from "@/server/services/notification.service";
import { getPrismaClient } from "@/lib/prisma";

async function processCallback(request: Request) {
  const url = new URL(request.url);
  const txRef = url.searchParams.get("tx_ref") ?? url.searchParams.get("trx_ref");
  if (!txRef) return NextResponse.json({ error: { message: "Missing transaction reference." } }, { status: 400 });
  const paid = await verifyChapaPayment(txRef);
  const result = await finalizeChapaPayment(txRef, paid);
  if (paid) {
    const sessionId = await getCartSessionId().catch(() => null);
    if (sessionId) {
      const cart = await getPrismaClient().cart.findUnique({ where: { sessionId }, select: { id: true } });
      if (cart) {
        await getPrismaClient().cartItem.deleteMany({ where: { cartId: cart.id } });
      }
    }
  }
  if (paid && result.updated) {
    const order = await getPrismaClient().order.findUnique({
      where: { id: result.order.id },
      include: { customer: { select: { name: true, email: true, phone: true } }, payment: { select: { amount: true, currency: true } } },
    });
    const customer = order?.customer;
    if (order && customer?.email) {
      await sendOrderEmail({
        to: customer.email,
        subject: `Order confirmed — ${result.order.id}`,
        html: `<p>Thank you for your order, ${escapeHtml(customer.name)}.</p><p>Your payment was confirmed. Order reference: ${escapeHtml(result.order.id)}.</p><p>Total: ${escapeHtml(order.payment?.amount.toString() ?? "")} ${escapeHtml(order.payment?.currency ?? "ETB")}.</p>`,
      }).catch(() => false);
    }
    if (order && customer?.phone) {
      await sendOrderSms({ to: customer.phone, body: `Your VirtualFit order ${result.order.id} is confirmed. Thank you.` }).catch(() => false);
    }
  }
  return NextResponse.json({ data: { txRef, paid, orderId: result.order.id } }, { status: paid ? 200 : 400 });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

export async function GET(request: Request) {
  try {
    return await processCallback(request);
  } catch {
    return NextResponse.json({ error: { message: "Could not verify or update this payment." } }, { status: 502 });
  }
}

export async function POST(request: Request) {
  try {
    return await processCallback(request);
  } catch {
    return NextResponse.json({ error: { message: "Could not verify or update this payment." } }, { status: 502 });
  }
}
