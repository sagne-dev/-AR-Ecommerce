import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { landmarkToWorld } from "@/features/ar-try-on/calculations/coordinateMapping";
import { calculateGarmentTransform } from "@/features/ar-try-on/calculations/garmentTransforms";
import { smoothGarmentTransform } from "@/features/ar-try-on/calculations/smoothing";
import { useCamera } from "@/features/ar-try-on/hooks/useCamera";
import { usePoseTracking } from "@/features/ar-try-on/hooks/usePoseTracking";
import {
  INITIAL_GARMENT_TRANSFORM,
  type NormalizedLandmark,
} from "@/features/ar-try-on/types/ar";
import {
  getUnsupportedCameraError,
  mapCameraError,
} from "@/features/ar-try-on/utils/cameraErrors";

const mockClose = vi.fn();
const mockDetectForVideo = vi.fn();

vi.mock("@/features/ar-try-on/engine/createPoseLandmarker", () => ({
  createPoseLandmarker: vi.fn(async () => ({
    detectForVideo: mockDetectForVideo,
    close: mockClose,
  })),
}));

afterEach(() => {
  vi.restoreAllMocks();
  mockClose.mockClear();
  mockDetectForVideo.mockClear();
});

describe("cameraErrors", () => {
  it("maps NotAllowedError to PERMISSION_DENIED", () => {
    const err = new Error("Permission denied");
    err.name = "NotAllowedError";
    const mapped = mapCameraError(err);
    expect(mapped.code).toBe("PERMISSION_DENIED");
    expect(mapped.title).toBe("Camera Permission Denied");
  });

  it("maps NotFoundError to NOT_FOUND", () => {
    const err = new Error("No device");
    err.name = "NotFoundError";
    expect(mapCameraError(err).code).toBe("NOT_FOUND");
  });

  it("returns UNSUPPORTED error info when mediaDevices is missing", () => {
    expect(getUnsupportedCameraError().code).toBe("UNSUPPORTED");
  });
});

describe("coordinateMapping and garmentTransforms", () => {
  it("maps center normalized coordinates to world origin", () => {
    const [x, y, z] = landmarkToWorld(0.5, 0.5, { width: 800, height: 600 }, true);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBe(0);
  });

  it("returns invisible transform when landmarks are missing or low-confidence", () => {
    expect(
      calculateGarmentTransform({
        landmarks: undefined,
        viewport: { width: 800, height: 600 },
      }).visible,
    ).toBe(false);

    const lowVis: NormalizedLandmark[] = [];
    lowVis[11] = { x: 0.6, y: 0.3, z: 0, visibility: 0.1 };
    lowVis[12] = { x: 0.4, y: 0.3, z: 0, visibility: 0.9 };
    expect(
      calculateGarmentTransform({
        landmarks: lowVis,
        viewport: { width: 800, height: 600 },
      }).visible,
    ).toBe(false);
  });

  it("calculates visible transform and respects userScale", () => {
    const landmarks: NormalizedLandmark[] = [];
    landmarks[11] = { x: 0.6, y: 0.3, z: 0, visibility: 0.95 };
    landmarks[12] = { x: 0.4, y: 0.3, z: 0, visibility: 0.95 };
    landmarks[23] = { x: 0.58, y: 0.65, z: 0, visibility: 0.9 };
    landmarks[24] = { x: 0.42, y: 0.65, z: 0, visibility: 0.9 };

    const base = calculateGarmentTransform({
      landmarks,
      viewport: { width: 800, height: 1000 },
      userScale: 1,
    });
    const scaled = calculateGarmentTransform({
      landmarks,
      viewport: { width: 800, height: 1000 },
      userScale: 1.2,
    });

    expect(base.visible).toBe(true);
    expect(scaled.scale[0]).toBeCloseTo(base.scale[0] * 1.2);
  });

  it("smooths transforms and hides when target becomes invisible", () => {
    const current = { ...INITIAL_GARMENT_TRANSFORM };
    const target = {
      position: [1, 2, 0] as [number, number, number],
      scale: [2, 3, 1] as [number, number, number],
      rotationZ: 0.1,
      visible: true,
      confidence: 0.9,
    };

    smoothGarmentTransform(current, target, 0.5);
    expect(current.visible).toBe(true);
    expect(current.position[0]).toBe(1);

    smoothGarmentTransform(current, { ...INITIAL_GARMENT_TRANSFORM }, 0.5);
    expect(current.visible).toBe(false);
  });
});

describe("useCamera lifecycle", () => {
  it("stays idle until startCamera is called and stops all tracks on stopCamera", async () => {
    const trackStop = vi.fn();
    const fakeStream = {
      getTracks: () => [{ stop: trackStop }],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => fakeStream),
      },
    });

    const { result, unmount } = renderHook(() => useCamera());
    expect(result.current.status).toBe("idle");

    await act(async () => {
      await result.current.startCamera();
    });

    expect(result.current.status).toBe("active");

    act(() => {
      result.current.stopCamera();
    });

    expect(result.current.status).toBe("idle");
    expect(trackStop).toHaveBeenCalledTimes(1);

    unmount();
  });

  it("handles permission denial gracefully", async () => {
    const deniedError = new Error("Denied");
    deniedError.name = "NotAllowedError";

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => {
          throw deniedError;
        }),
      },
    });

    const { result } = renderHook(() => useCamera());

    await act(async () => {
      await result.current.startCamera();
    });

    expect(result.current.status).toBe("denied");
    expect(result.current.error?.code).toBe("PERMISSION_DENIED");
  });
});

describe("usePoseTracking lifecycle", () => {
  it("initializes PoseLandmarker when active and cleans up on unmount", async () => {
    const videoRef = { current: null };

    const { result, unmount } = renderHook(() =>
      usePoseTracking({ videoRef, isActive: true }),
    );

    await waitFor(() => {
      expect(result.current.trackingStatus).toBe("ready");
    });

    unmount();
    expect(mockClose).toHaveBeenCalledTimes(1);
  });
});
