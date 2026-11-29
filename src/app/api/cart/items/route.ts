import { NextRequest, NextResponse } from "next/server";
import {
  CART_SESSION_COOKIE,
  getOrCreateCartSessionId,
} from "@/server/auth/cart-session";
import { ApiError, handleApiError } from "@/server/errors/api-error";
import { addItemToCart } from "@/server/services/cart.service";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const { sessionId, isNew } = await getOrCreateCartSessionId();
    const cart = await addItemToCart(sessionId, body);
    const response = NextResponse.json({ data: cart }, { status: 200 });

    if (isNew) {
      response.cookies.set(CART_SESSION_COOKIE, sessionId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
