import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postTryOnAiRoute } from "@/app/api/try-on/ai/route";
import { generateAiTryOn } from "@/server/services/try-on-ai.service";
import { tryOnAiRequestSchema } from "@/server/validators/try-on-ai.validator";

const SAMPLE_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("tryOnAiRequestSchema", () => {
  it("requires explicit consentAccepted=true and valid base64 image data URL", () => {
    expect(() =>
      tryOnAiRequestSchema.parse({
        productSlug: "solene-blazer",
        userImageDataUrl: SAMPLE_PNG_DATA_URL,
        consentAccepted: false,
      }),
    ).toThrow();

    expect(() =>
      tryOnAiRequestSchema.parse({
        productSlug: "solene-blazer",
        userImageDataUrl: "https://example.com/not-data-url.png",
        consentAccepted: true,
      }),
    ).toThrow();

    const valid = tryOnAiRequestSchema.parse({
      productSlug: "solene-blazer",
      userImageDataUrl: SAMPLE_PNG_DATA_URL,
      consentAccepted: true,
    });
    expect(valid.consentAccepted).toBe(true);
  });
});

describe("generateAiTryOn", () => {
  it("returns CONFIGURED_FALLBACK honestly when VTON env vars are unset", async () => {
    vi.stubEnv("VTON_API_URL", "");
    vi.stubEnv("VTON_API_KEY", "");

    const res = await generateAiTryOn({
      productSlug: "solene-blazer",
      userImageDataUrl: SAMPLE_PNG_DATA_URL,
      consentAccepted: true,
    });

    expect(res.mode).toBe("CONFIGURED_FALLBACK");
    expect(res.externalProviderConfigured).toBe(false);
    expect(res.resultImageUrl).toBeNull();
  });

  it("calls external VTON provider when VTON_API_URL and VTON_API_KEY are configured", async () => {
    vi.stubEnv("VTON_API_URL", "https://vton.example.com/synthesize");
    vi.stubEnv("VTON_API_KEY", "secret-test-key");

    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          resultImageUrl: "https://cdn.example.com/result.png",
        }),
        { status: 200 },
      ),
    );

    const res = await generateAiTryOn(
      {
        productSlug: "solene-blazer",
        userImageDataUrl: SAMPLE_PNG_DATA_URL,
        consentAccepted: true,
      },
      mockFetch as unknown as typeof fetch,
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(res.mode).toBe("EXTERNAL_VTON");
    expect(res.externalProviderConfigured).toBe(true);
    expect(res.resultImageUrl).toBe("https://cdn.example.com/result.png");
  });

  it("throws 404 when product does not exist", async () => {
    await expect(
      generateAiTryOn({
        productSlug: "nonexistent-garment",
        userImageDataUrl: SAMPLE_PNG_DATA_URL,
        consentAccepted: true,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });
});

describe("POST /api/try-on/ai route handler", () => {
  it("returns 400 on invalid JSON or missing consent", async () => {
    const badJsonReq = new NextRequest("http://localhost:3000/api/try-on/ai", {
      method: "POST",
      body: "{bad",
    });
    expect((await postTryOnAiRoute(badJsonReq)).status).toBe(400);

    const noConsentReq = new NextRequest(
      "http://localhost:3000/api/try-on/ai",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: "solene-blazer",
          userImageDataUrl: SAMPLE_PNG_DATA_URL,
          consentAccepted: false,
        }),
      },
    );
    expect((await postTryOnAiRoute(noConsentReq)).status).toBe(400);
  });
});
