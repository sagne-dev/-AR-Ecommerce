import { getProductBySlug } from "@/features/products/data/mock-products";
import { ApiError } from "@/server/errors/api-error";
import { tryOnAiRequestSchema } from "@/server/validators/try-on-ai.validator";

export interface TryOnAiResponseData {
  mode: "EXTERNAL_VTON" | "CONFIGURED_FALLBACK";
  externalProviderConfigured: boolean;
  productSlug: string;
  productName: string;
  resultImageUrl: string | null;
  message: string;
}

export async function generateAiTryOn(
  rawBody: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<TryOnAiResponseData> {
  const input = tryOnAiRequestSchema.parse(rawBody);
  const product = getProductBySlug(input.productSlug);

  if (!product) {
    throw new ApiError("NOT_FOUND", "Product not found.", 404);
  }

  const vtonUrl = process.env.VTON_API_URL?.trim();
  const vtonKey = process.env.VTON_API_KEY?.trim();

  if (!vtonUrl || !vtonKey) {
    return {
      mode: "CONFIGURED_FALLBACK",
      externalProviderConfigured: false,
      productSlug: product.slug,
      productName: product.name,
      resultImageUrl: null,
      message:
        "No external AI VTO provider key is configured on the server (VTON_API_URL / VTON_API_KEY). Returning a safe fallback response without calling an external provider.",
    };
  }

  const providerResponse = await fetchImpl(vtonUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${vtonKey}`,
    },
    body: JSON.stringify({
      personImage: input.userImageDataUrl,
      garmentImage: product.images[0] ?? "",
      garmentCategory: product.category,
      productName: product.name,
    }),
  });

  if (!providerResponse.ok) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "The AI virtual try-on provider could not process this request.",
      502,
    );
  }

  const providerData = (await providerResponse.json().catch(() => null)) as {
    resultImageUrl?: string;
  } | null;

  if (!providerData?.resultImageUrl) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "The AI virtual try-on provider returned an unexpected response.",
      502,
    );
  }

  return {
    mode: "EXTERNAL_VTON",
    externalProviderConfigured: true,
    productSlug: product.slug,
    productName: product.name,
    resultImageUrl: providerData.resultImageUrl,
    message: "AI virtual try-on image generated.",
  };
}
