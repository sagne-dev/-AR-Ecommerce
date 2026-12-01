import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TRYON_PHOTO_STORAGE_KEY,
  TRYON_UI_STORAGE_KEY,
  useVirtualTryOn,
  VirtualTryOnProvider,
} from "@/features/virtual-try-on/context/VirtualTryOnContext";
import {
  mapWebcamError,
  validateCustomerImageFile,
} from "@/features/virtual-try-on/utils/image-processing";

const SAMPLE_CUSTOMER_PHOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const GENERATED_BLAZER_IMAGE =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/BLAZER==";
const GENERATED_JACKET_IMAGE =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/JACKET==";

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("image-processing validation and webcam error mapping", () => {
  it("validates image type and file size", () => {
    const validFile = new File(["abc"], "me.jpg", { type: "image/jpeg" });
    expect(validateCustomerImageFile(validFile)).toBeNull();

    const invalidType = new File(["abc"], "doc.pdf", {
      type: "application/pdf",
    });
    expect(validateCustomerImageFile(invalidType)).toMatch(/JPG, JPEG, PNG/i);

    const emptyFile = new File([], "empty.png", { type: "image/png" });
    expect(validateCustomerImageFile(emptyFile)).toMatch(/empty/i);
  });

  it("maps webcam permission and availability errors", () => {
    const denied = new Error("Denied");
    denied.name = "NotAllowedError";
    expect(mapWebcamError(denied)).toMatch(/denied/i);

    const notFound = new Error("None");
    notFound.name = "NotFoundError";
    expect(mapWebcamError(notFound)).toMatch(/No camera/i);
  });
});

describe("VirtualTryOnProvider persistence, consecutive products, and duplicate guard", () => {
  it("preserves original photo across consecutive try-ons, handles reset/clear, and prevents duplicates", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(init?.body as string) as {
        productSlug: string;
        customerImageDataUrl: string;
      };
      expect(body.customerImageDataUrl).toBe(SAMPLE_CUSTOMER_PHOTO);

      const generated =
        body.productSlug === "solene-blazer"
          ? GENERATED_BLAZER_IMAGE
          : GENERATED_JACKET_IMAGE;

      return new Response(
        JSON.stringify({
          data: {
            model: "gemini-2.5-flash-image",
            productSlug: body.productSlug,
            productName: body.productSlug,
            generatedImageDataUrl: generated,
            caption: null,
          },
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useVirtualTryOn(), {
      wrapper: VirtualTryOnProvider,
    });

    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    act(() => {
      result.current.setCustomerPhoto(SAMPLE_CUSTOMER_PHOTO);
    });
    expect(window.sessionStorage.getItem(TRYON_PHOTO_STORAGE_KEY)).toBe(
      SAMPLE_CUSTOMER_PHOTO,
    );

    await act(async () => {
      const p1 = result.current.requestTryOn({
        slug: "solene-blazer",
        name: "Solene Blazer",
        imageUrl: "/images/solene-blazer.jpg",
        categoryLabel: "Blazers",
      });
      const p2 = result.current.requestTryOn({
        slug: "cargo-jacket",
        name: "Cargo Jacket",
        imageUrl: "/images/cargo-jacket.jpg",
        categoryLabel: "Jackets",
      });
      await Promise.all([p1, p2]);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.generatedResult?.generatedImageDataUrl).toBe(
      GENERATED_BLAZER_IMAGE,
    );
    expect(result.current.originalPhotoDataUrl).toBe(SAMPLE_CUSTOMER_PHOTO);

    await act(async () => {
      await result.current.requestTryOn({
        slug: "cargo-jacket",
        name: "Cargo Jacket",
        imageUrl: "/images/cargo-jacket.jpg",
        categoryLabel: "Jackets",
      });
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.generatedResult?.generatedImageDataUrl).toBe(
      GENERATED_JACKET_IMAGE,
    );
    expect(result.current.originalPhotoDataUrl).toBe(SAMPLE_CUSTOMER_PHOTO);

    act(() => {
      result.current.resetResult();
    });
    expect(result.current.generatedResult).toBeNull();
    expect(result.current.originalPhotoDataUrl).toBe(SAMPLE_CUSTOMER_PHOTO);

    act(() => {
      result.current.clearSession();
    });
    expect(result.current.originalPhotoDataUrl).toBeNull();
    expect(window.sessionStorage.getItem(TRYON_PHOTO_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(TRYON_UI_STORAGE_KEY)).toBeNull();
  });

  it("handles sessionStorage quota error gracefully and preserves original photo on API failure", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError", "QuotaExceededError");
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({ error: { message: "Gemini failed" } }),
          { status: 502 },
        ),
      ),
    );

    const { result } = renderHook(() => useVirtualTryOn(), {
      wrapper: VirtualTryOnProvider,
    });
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    act(() => {
      result.current.setCustomerPhoto(SAMPLE_CUSTOMER_PHOTO);
    });
    expect(result.current.storageWarning).toMatch(/quota/i);
    expect(result.current.originalPhotoDataUrl).toBe(SAMPLE_CUSTOMER_PHOTO);

    await act(async () => {
      await result.current.requestTryOn({
        slug: "solene-blazer",
        name: "Solene Blazer",
        imageUrl: "/images/solene-blazer.jpg",
        categoryLabel: "Blazers",
      });
    });

    expect(result.current.error).toBe("Gemini failed");
    expect(result.current.originalPhotoDataUrl).toBe(SAMPLE_CUSTOMER_PHOTO);
  });
});
