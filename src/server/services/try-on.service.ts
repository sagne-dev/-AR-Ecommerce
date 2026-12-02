import { readFile } from "node:fs/promises";
import path from "node:path";
import { getProductBySlug } from "@/features/products/data/mock-products";
import { getGeminiApiKey, getGeminiKeyDiagnostics } from "@/lib/env";
import { ApiError } from "@/server/errors/api-error";
import { tryOnRequestSchema } from "@/server/validators/try-on.validator";

// Gemini's image-generation model must support both image inputs and image outputs.
// Keep this server-side so the provider model can be changed without shipping a
// new browser bundle when Google retires or renames a preview model.
export const GEMINI_TRYON_MODEL =
  process.env.GEMINI_TRYON_MODEL?.trim() || "gemini-2.5-flash-image";
const GEMINI_TIMEOUT_MS = 45_000;

const VIRTUAL_TRYON_INSTRUCTION = [
  "Use the first image as the customer's original photograph and the second image as the exact clothing product reference.",
  "Generate a realistic virtual try-on image showing the same person wearing the clothing item from the product reference.",
  "Preserve the customer's recognizable facial features, identity, hairstyle, skin tone, body proportions, pose, and overall appearance as closely as possible.",
  "Transfer the selected garment while preserving its important visual characteristics, including its color, pattern, material appearance, design, neckline, sleeves, buttons, logos, and other distinctive details.",
  "Make the clothing look naturally worn, with realistic fabric folds, lighting, shadows, and positioning.",
  "Preserve the original background and camera perspective wherever possible.",
  "Do not invent a different clothing design or substitute a different product.",
  "The final result should look like a realistic photograph rather than an illustration or 3D rendering.",
].join("\n\n");

export interface TryOnResultData {
  model: string;
  productSlug: string;
  productName: string;
  generatedImageDataUrl: string;
  caption: string | null;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl,
  );
  if (!match?.[1] || !match[2]) {
    throw new ApiError("VALIDATION_ERROR", "Invalid customer image format.", 400);
  }
  const normalizedMime = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  return { mimeType: normalizedMime, data: match[2] };
}

async function readTrustedProductImage(
  imagePath: string,
): Promise<{ mimeType: string; data: string }> {
  if (/^https:\/\//i.test(imagePath)) {
    let url: URL;
    try { url = new URL(imagePath); } catch { throw new ApiError("VALIDATION_ERROR", "Invalid product image URL.", 400); }
    if (url.hostname.toLowerCase() !== "res.cloudinary.com") {
      throw new ApiError("VALIDATION_ERROR", "Only trusted Cloudinary product images are supported.", 400);
    }
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect: "error" });
    } catch {
      throw new ApiError("INTERNAL_SERVER_ERROR", "Could not load the product image for try-on.", 502);
    }
    if (!response.ok) throw new ApiError("INTERNAL_SERVER_ERROR", "Could not load the product image for try-on.", 502);
    const contentType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (!contentType || !["image/png", "image/jpeg", "image/webp"].includes(contentType)) {
      throw new ApiError("VALIDATION_ERROR", "The product image must be PNG, JPEG, or WebP.", 400);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 8 * 1024 * 1024) {
      throw new ApiError("VALIDATION_ERROR", "The product image is empty or too large for try-on.", 400);
    }
    return { mimeType: contentType, data: bytes.toString("base64") };
  }

  if (!imagePath.startsWith("/images/") || imagePath.includes("..")) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Product reference image path is invalid.", 500);
  }
  const publicDir = path.resolve(process.cwd(), "public");
  const resolvedPath = path.resolve(publicDir, imagePath.slice(1));
  if (!resolvedPath.startsWith(publicDir)) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Product reference image path is outside public storage.", 500);
  }
  const bytes = await readFile(resolvedPath);
  const ext = path.extname(resolvedPath).toLowerCase();
  const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return { mimeType, data: bytes.toString("base64") };
}

interface GeminiCandidatePart {
  text?: string;
  inlineData?: {
    mimeType?: string;
    data?: string;
  };
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiCandidatePart[];
    };
  }>;
  error?: {
    message?: string;
    status?: string;
  };
}

export async function generateGeminiTryOnWithProductImage(
  input: { productSlug: string; customerImageDataUrl: string },
  product: { slug: string; name: string; categoryLabel: string; imageUrl: string },
  fetchImpl: typeof fetch = fetch,
): Promise<TryOnResultData> {
  if (!product.imageUrl) throw new ApiError("CONFLICT", "This product does not have an image for try-on.", 409);
  const apiKey = getGeminiApiKey();
  const keyDiag = getGeminiKeyDiagnostics(apiKey);
  if (!apiKey) {
    console.warn("[try-on] GEMINI_API_KEY missing on server.", keyDiag);
    throw new ApiError("INTERNAL_SERVER_ERROR", "Gemini Virtual Try-On is not configured on the server (missing GEMINI_API_KEY).", 503);
  }
  const customerImage = parseDataUrl(input.customerImageDataUrl);
  const productImage = await readTrustedProductImage(product.imageUrl);
  return requestGeminiTryOn({ input, product, customerImage, productImage, apiKey, keyDiag, fetchImpl });
}

export async function generateGeminiTryOn(
  rawBody: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<TryOnResultData> {
  const input = tryOnRequestSchema.parse(rawBody);
  const product = getProductBySlug(input.productSlug);
  if (!product || !product.images[0]) throw new ApiError("NOT_FOUND", "Product not found.", 404);
  return generateGeminiTryOnWithProductImage(input, {
    slug: product.slug,
    name: product.name,
    categoryLabel: product.categoryLabel,
    imageUrl: product.images[0],
  }, fetchImpl);
}

async function requestGeminiTryOn(args: {
  input: { productSlug: string; customerImageDataUrl: string };
  product: { slug: string; name: string; categoryLabel: string };
  customerImage: { mimeType: string; data: string };
  productImage: { mimeType: string; data: string };
  apiKey: string;
  keyDiag: ReturnType<typeof getGeminiKeyDiagnostics>;
  fetchImpl: typeof fetch;
}): Promise<TryOnResultData> {
  const { product, customerImage, productImage, apiKey, keyDiag, fetchImpl } = args;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TRYON_MODEL}:generateContent`;
  let response: Response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${VIRTUAL_TRYON_INSTRUCTION}\n\nSelected Product: ${product.name} (${product.categoryLabel}).`,
              },
              {
                inlineData: {
                  mimeType: customerImage.mimeType,
                  data: customerImage.data,
                },
              },
              {
                inlineData: {
                  mimeType: productImage.mimeType,
                  data: productImage.data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: {
            aspectRatio: "3:4",
          },
        },
      }),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Gemini image generation timed out. Please try again.",
        504,
      );
    }
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Unable to reach Gemini image generation service.",
      502,
    );
  }

  if (response.status === 429) {
    const rateLimitPayload = (await response
      .json()
      .catch(() => null)) as GeminiGenerateContentResponse | null;
    const providerHint = rateLimitPayload?.error?.message;
    const isQuotaZero =
      typeof providerHint === "string" &&
      /quota|billing|limit:\s*0|exhausted/i.test(providerHint);

    throw new ApiError(
      "CONFLICT",
      isQuotaZero
        ? `Gemini API quota for ${GEMINI_TRYON_MODEL} is exhausted or requires billing enabled on your Google AI Studio project.`
        : "Virtual Try-On is temporarily rate-limited. Please wait a moment and retry.",
      429,
    );
  }

  const payload = (await response
    .json()
    .catch(() => null)) as GeminiGenerateContentResponse | null;

  if (!response.ok) {
    const providerMessage = payload?.error?.message?.trim();
    console.warn("[try-on] Gemini API rejected request.", {
      status: response.status,
      keyFormat: keyDiag.format,
      keyLength: keyDiag.length,
      providerStatus: payload?.error?.status ?? null,
    });
    throw new ApiError(
      response.status === 400 || response.status === 401 || response.status === 403
        ? "UNAUTHORIZED"
        : "INTERNAL_SERVER_ERROR",
      providerMessage
        ? `Gemini API (${response.status}): ${providerMessage}`
        : "Gemini could not generate a try-on image for this request.",
      response.status === 400 || response.status === 401 || response.status === 403
        ? response.status
        : 502,
    );
  }

  const parts = payload?.candidates?.[0]?.content?.parts ?? [];
  let generatedImageDataUrl: string | null = null;
  const textParts: string[] = [];

  for (const part of parts) {
    if (part.text) {
      textParts.push(part.text.trim());
    }
    if (part.inlineData?.data && part.inlineData?.mimeType && !generatedImageDataUrl) {
      generatedImageDataUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }

  if (!generatedImageDataUrl) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Gemini did not return a generated image. Please try again with a clear front-facing photo.",
      502,
    );
  }

  return {
    model: GEMINI_TRYON_MODEL,
    productSlug: product.slug,
    productName: product.name,
    generatedImageDataUrl,
    caption: textParts.length > 0 ? textParts.join(" ") : null,
  };
}
