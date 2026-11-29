import { NextRequest, NextResponse } from "next/server";
import { getCartSessionId } from "@/server/auth/cart-session";
import { ApiError, handleApiError } from "@/server/errors/api-error";
import {
  removeCartItem,
  updateCartItemQuantity,
} from "@/server/services/cart.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const { id } = await context.params;
    const sessionId = await getCartSessionId();
    const cart = await updateCartItemQuantity(sessionId, id, body);
    return NextResponse.json({ data: cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const sessionId = await getCartSessionId();
    const cart = await removeCartItem(sessionId, id);
    return NextResponse.json({ data: cart }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
