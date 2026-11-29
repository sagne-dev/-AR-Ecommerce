import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/errors/api-error";
import { getProductArAssetsBySlug } from "@/server/services/product.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const result = await getProductArAssetsBySlug(slug);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
