import { NextRequest, NextResponse } from "next/server";
import { getCartSessionId } from "@/server/auth/cart-session";
import { ApiError, handleApiError } from "@/server/errors/api-error";
import { processMockCheckout } from "@/server/services/checkout.service";

export async function POST(request: NextRequest) {
  try {
    let body: unknown = {};
    const contentLength = request.headers.get("content-length");
    if (contentLength && Number(contentLength) > 0) {
      try {
        body = await request.json();
      } catch {
        throw new ApiError("VALIDATION_ERROR", "Invalid JSON request body.", 400);
      }
    }

    const sessionId = await getCartSessionId();
    const result = await processMockCheckout(sessionId, body);
    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
