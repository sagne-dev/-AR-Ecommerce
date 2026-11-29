import { NextResponse } from "next/server";
import { getCartSessionId } from "@/server/auth/cart-session";
import { handleApiError } from "@/server/errors/api-error";
import { clearCart, getCart } from "@/server/services/cart.service";

export async function GET() {
  try {
    const sessionId = await getCartSessionId();
    const cart = await getCart(sessionId);
    return NextResponse.json({ data: cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const sessionId = await getCartSessionId();
    const cart = await clearCart(sessionId);
    return NextResponse.json({ data: cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
