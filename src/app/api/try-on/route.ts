import { getProductBySlug } from "@/features/products/data/mock-products";
import { getPrismaClient } from "@/lib/prisma";
import { ApiError } from "@/server/errors/api-error";
import { tryOnRequestSchema } from "@/server/validators/try-on.validator";
import { generateGeminiTryOnWithProductImage } from "@/server/services/try-on.service";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }
    const input = tryOnRequestSchema.parse(body);
    const prisma = getPrismaClient();
    const databaseProduct = await prisma.product.findFirst({
      where: { slug: input.productSlug, isActive: true, tryOnSupported: true },
      include: { category: { select: { name: true } }, assets: { where: { type: "PRODUCT_IMAGE" }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], take: 1 } },
    });
    if (databaseProduct) {
      const imageUrl = databaseProduct.assets[0]?.url;
      if (!imageUrl) throw new ApiError("CONFLICT", "This product does not have a try-on image yet.", 409);
      const result = await generateGeminiTryOnWithProductImage(input, {
        slug: databaseProduct.slug,
        name: databaseProduct.name,
        categoryLabel: databaseProduct.category.name,
        imageUrl,
      });
      return Response.json({ data: result });
    }
    const mockProduct = getProductBySlug(input.productSlug);
    if (!mockProduct) throw new ApiError("NOT_FOUND", "Product not found.", 404);
    const result = await generateGeminiTryOnWithProductImage(input, {
      slug: mockProduct.slug,
      name: mockProduct.name,
      categoryLabel: mockProduct.categoryLabel,
      imageUrl: mockProduct.images[0] ?? "",
    });
    return Response.json({ data: result });
  } catch (error) {
    const { handleApiError } = await import("@/server/errors/api-error");
    return handleApiError(error);
  }
}
