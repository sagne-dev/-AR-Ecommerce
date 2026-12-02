import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/customer-auth";
import { getCartSessionId } from "@/server/auth/cart-session";
import { ApiError, handleApiError } from "@/server/errors/api-error";
import { processChapaCheckout, processMockCheckout } from "@/server/services/checkout.service";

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

    const customerSession = await requireCustomerSession();
    const sessionId = await getCartSessionId();
    const mode = request.nextUrl.searchParams.get("mode");
    if (mode === "chapa") {
      const result = await processChapaCheckout(sessionId, body, customerSession);
      return NextResponse.json({ data: result }, { status: 200 });
    }
    const result = await processMockCheckout(sessionId, body, undefined, customerSession);
    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
