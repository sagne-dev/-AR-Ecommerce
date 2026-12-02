import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { fetchNormalizedProduct } from "../../../../../../scripts/product-fetcher/index";
import { ApiError, handleApiError } from "@/server/errors/api-error";

function isPublicProductUrl(value: string): boolean {
  const parsed = new URL(value);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname === "::1" ||
    hostname === "0.0.0.0"
  ) {
    return false;
  }

  const ipv4 = hostname.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!ipv4) return true;

  const octets = ipv4.slice(1).map(Number);
  const [first = 0, second = 0] = octets;
  if (octets.some((part) => part < 0 || part > 255)) return false;
  return !(
    first === 10 ||
    first === 127 ||
    first === 0 ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

const fetchProductRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Enter a valid product URL.")
    .max(2048)
    .refine(isPublicProductUrl, "Only public HTTP(S) product URLs are supported."),
});

export async function POST(request: Request) {
  try {
    await requireAdminSession();

    const body = fetchProductRequestSchema.parse(await request.json());
    const product = await fetchNormalizedProduct(body.url, {
      timeoutMs: 12000,
      maxRetries: 2,
      minRequestIntervalMs: 1000,
      respectRobotsTxt: true,
    });

    if (!product.title && product.images.length === 0) {
      throw new ApiError(
        "CONFLICT",
        "The source did not expose usable product information. Use a public product page or an official store API URL.",
        422,
      );
    }

    return NextResponse.json({ data: product }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
