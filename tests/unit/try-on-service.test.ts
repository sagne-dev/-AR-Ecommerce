// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postTryOnRoute } from "@/app/api/try-on/route";
import {
  GEMINI_TRYON_MODEL,
  generateGeminiTryOn,
} from "@/server/services/try-on.service";
import { tryOnRequestSchema } from "@/server/validators/try-on.validator";

const SAMPLE_CUSTOMER_PHOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("tryOnRequestSchema and generateGeminiTryOn (node server env)", () => {
  it("validates customerImageDataUrl and productSlug", () => {
    expect(() =>
      tryOnRequestSchema.parse({
        productSlug: "INVALID SLUG",
        customerImageDataUrl: SAMPLE_CUSTOMER_PHOTO,
      }),
    ).toThrow();

    expect(() =>
      tryOnRequestSchema.parse({
        productSlug: "everlane-dream-blazer",
        customerImageDataUrl: "https://example.com/photo.jpg",
      }),
    ).toThrow();
  });

  it("returns 503 when GEMINI_API_KEY is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(
      generateGeminiTryOn({
        productSlug: "everlane-dream-blazer",
        customerImageDataUrl: SAMPLE_CUSTOMER_PHOTO,
      }),
    ).rejects.toMatchObject({ status: 503 });
  });

  it("calls gemini-3.1-flash-image with customer + trusted product image and parses response", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");

    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  { text: "Generated virtual try-on preview." },
                  {
                    inlineData: {
                      mimeType: "image/png",
                      data: "GENERATED_BASE64",
                    },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const result = await generateGeminiTryOn(
      {
        productSlug: "everlane-dream-blazer",
        customerImageDataUrl: SAMPLE_CUSTOMER_PHOTO,
      },
      mockFetch as unknown as typeof fetch,
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = mockFetch.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(calledUrl).toContain(
      `/models/${GEMINI_TRYON_MODEL}:generateContent`,
    );
    expect(
      (calledInit.headers as Record<string, string>)["x-goog-api-key"],
    ).toBe("test-gemini-key");

    const parsedBody = JSON.parse(calledInit.body as string) as {
      contents: Array<{ parts: Array<{ inlineData?: { data: string } }> }>;
    };
    expect(parsedBody.contents[0]?.parts).toHaveLength(3);
    expect(parsedBody.contents[0]?.parts[1]?.inlineData?.data).toBeTruthy();
    expect(parsedBody.contents[0]?.parts[2]?.inlineData?.data).toBeTruthy();

    expect(result.model).toBe("gemini-3.1-flash-image");
    expect(result.generatedImageDataUrl).toBe(
      "data:image/png;base64,GENERATED_BASE64",
    );
    expect(result.caption).toBe("Generated virtual try-on preview.");
  });

  it("handles Gemini rate limits (429) and timeouts (504)", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");

    const rateLimitFetch = vi.fn(async () => new Response("{}", { status: 429 }));
    await expect(
      generateGeminiTryOn(
        {
          productSlug: "everlane-dream-blazer",
          customerImageDataUrl: SAMPLE_CUSTOMER_PHOTO,
        },
        rateLimitFetch as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({ status: 429 });

    const timeoutFetch = vi.fn(async () => {
      const err = new Error("Timed out");
      err.name = "TimeoutError";
      throw err;
    });
    await expect(
      generateGeminiTryOn(
        {
          productSlug: "everlane-dream-blazer",
          customerImageDataUrl: SAMPLE_CUSTOMER_PHOTO,
        },
        timeoutFetch as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({ status: 504 });
  });

  it("POST /api/try-on returns 400 on invalid JSON", async () => {
    const req = new NextRequest("http://localhost:3000/api/try-on", {
      method: "POST",
      body: "{bad",
    });
    expect((await postTryOnRoute(req)).status).toBe(400);
  });
});
