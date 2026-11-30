import { NextRequest, NextResponse } from "next/server";
import { ApiError, handleApiError } from "@/server/errors/api-error";
import { generateGeminiTryOn } from "@/server/services/try-on.service";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const result = await generateGeminiTryOn(body);
    return NextResponse.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
