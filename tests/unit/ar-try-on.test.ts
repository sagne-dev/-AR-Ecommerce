import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { landmarkToWorld } from "@/features/ar-try-on/calculations/coordinateMapping";
import { calculateGarmentTransform } from "@/features/ar-try-on/calculations/garmentTransforms";
import {
  OneEuroFilter,
  OneEuroTransformFilter,
} from "@/features/ar-try-on/calculations/oneEuroFilter";
import { smoothGarmentTransform } from "@/features/ar-try-on/calculations/smoothing";
import { useCamera } from "@/features/ar-try-on/hooks/useCamera";
import { usePoseTracking } from "@/features/ar-try-on/hooks/usePoseTracking";
import { getGarmentCalibration } from "@/features/ar-try-on/models/garmentCalibration";
import {
  INITIAL_GARMENT_TRANSFORM,
  type NormalizedLandmark,
} from "@/features/ar-try-on/types/ar";
import {
  getUnsupportedCameraError,
  mapCameraError,
} from "@/features/ar-try-on/utils/cameraErrors";
import { captureFittingSnapshot } from "@/features/ar-try-on/utils/snapshot";

const mockClose = vi.fn();
const mockDetectForVideo = vi.fn();
const mockSegmentClose = vi.fn();

vi.mock("@/features/ar-try-on/engine/createPoseLandmarker", () => ({
  createPoseLandmarker: vi.fn(async () => ({
    landmarker: {
      detectForVideo: mockDetectForVideo,
      close: mockClose,
    },
    delegate: "GPU" as const,
  })),
}));

vi.mock("@/features/ar-try-on/engine/createImageSegmenter", () => ({
  createImageSegmenter: vi.fn(async () => ({
    segmenter: {
      segmentForVideo: vi.fn(() => ({ close: vi.fn() })),
      close: mockSegmentClose,
    },
    delegate: "GPU" as const,
  })),
}));

afterEach(() => {
  vi.restoreAllMocks();
  mockClose.mockClear();
  mockDetectForVideo.mockClear();
  mockSegmentClose.mockClear();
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

describe("OneEuroFilter and OneEuroTransformFilter", () => {
  it("smooths jittery inputs and tracks rapid jumps", () => {
    const filter = new OneEuroFilter(1.0, 0.05);
    const s1 = filter.filter(0, 0);
    const s2 = filter.filter(0.02, 0.016);
    expect(s1).toBe(0);
    expect(s2).toBeGreaterThan(0);
    expect(s2).toBeLessThan(0.02);

    const rapid = filter.filter(1.0, 0.032);
    expect(rapid).toBeGreaterThan(0.02);
  });

  it("filters GarmentTransform in-place and resets when invisible", () => {
    const tfFilter = new OneEuroTransformFilter();
    const out = {
      ...INITIAL_GARMENT_TRANSFORM,
      position: [0, 0, 0] as [number, number, number],
      scale: [1, 1, 1] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
    };

    const target = {
      ...INITIAL_GARMENT_TRANSFORM,
      position: [0.5, 0.2, 0] as [number, number, number],
      scale: [1.2, 1.5, 0.6] as [number, number, number],
      rotation: [0.05, 0.25, -0.04] as [number, number, number],
      leftSleeveAngle: 0.45,
      rightSleeveAngle: -0.35,
      visible: true,
      confidence: 0.92,
    };

    tfFilter.filterInPlace(target, out, 0.1);
    expect(out.visible).toBe(true);
    expect(out.rotation[1]).toBeCloseTo(0.25);

    tfFilter.filterInPlace({ ...INITIAL_GARMENT_TRANSFORM }, out, 0.12);
    expect(out.visible).toBe(false);
  });
});

describe("coordinateMapping, 3D orientation, sleeve angles, and occluders", () => {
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

  it("calculates 3D yaw/pitch, sleeve angles, and arm/head depth occluders", () => {
    const landmarks: NormalizedLandmark[] = [];
    landmarks[0] = { x: 0.5, y: 0.18, z: -0.1, visibility: 0.95 };
    landmarks[11] = { x: 0.6, y: 0.3, z: 0, visibility: 0.95 };
    landmarks[12] = { x: 0.4, y: 0.3, z: 0, visibility: 0.95 };
    landmarks[13] = { x: 0.72, y: 0.45, z: -0.15, visibility: 0.9 };
    landmarks[14] = { x: 0.28, y: 0.45, z: 0.05, visibility: 0.9 };
    landmarks[15] = { x: 0.65, y: 0.55, z: -0.2, visibility: 0.9 };
    landmarks[23] = { x: 0.58, y: 0.65, z: 0, visibility: 0.9 };
    landmarks[24] = { x: 0.42, y: 0.65, z: 0, visibility: 0.9 };

    const worldLandmarks: NormalizedLandmark[] = [];
    worldLandmarks[11] = { x: 0.18, y: -0.2, z: 0.08 };
    worldLandmarks[12] = { x: -0.18, y: -0.2, z: -0.08 };
    worldLandmarks[13] = { x: 0.28, y: 0.05, z: -0.12 };
    worldLandmarks[14] = { x: -0.28, y: 0.05, z: 0.05 };
    worldLandmarks[23] = { x: 0.14, y: 0.3, z: 0 };
    worldLandmarks[24] = { x: -0.14, y: 0.3, z: 0 };

    const calibration = getGarmentCalibration("solene-blazer", "blazers");
    const result = calculateGarmentTransform({
      landmarks,
      worldLandmarks,
      viewport: { width: 800, height: 1000 },
      userScale: 1,
      calibration,
    });

    expect(result.visible).toBe(true);
    expect(Math.abs(result.rotation[1])).toBeGreaterThan(0.1); // Yaw detected
    expect(result.headOccluder.visible).toBe(true);
    expect(result.leftArmOccluder.visible).toBe(true); // Left arm forward
    expect(result.rightArmOccluder.visible).toBe(false); // Right arm back
    expect(result.leftSleeveAngle).not.toBe(0);
  });

  it("smooths transforms and hides when target becomes invisible", () => {
    const current = {
      ...INITIAL_GARMENT_TRANSFORM,
      position: [0, 0, 0] as [number, number, number],
      scale: [1, 1, 1] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
    };
    const target = {
      ...INITIAL_GARMENT_TRANSFORM,
      position: [1, 2, 0] as [number, number, number],
      scale: [2, 3, 1] as [number, number, number],
      rotation: [0, 0, 0.1] as [number, number, number],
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

describe("snapshot compositing", () => {
  it("composites mirrored video and WebGL canvas to PNG data URL", () => {
    const drawImage = vi.fn();
    const save = vi.fn();
    const restore = vi.fn();
    const translate = vi.fn();
    const scale = vi.fn();

    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage, save, restore, translate, scale }),
      toDataURL: () => "data:image/png;base64,MOCK",
    } as unknown as HTMLCanvasElement;

    vi.spyOn(document, "createElement").mockReturnValueOnce(fakeCanvas);

    const fakeVideo = { videoWidth: 640, videoHeight: 480 } as HTMLVideoElement;
    const fakeWebgl = { width: 640, height: 480 } as HTMLCanvasElement;

    const url = captureFittingSnapshot(fakeVideo, fakeWebgl, true);
    expect(url).toBe("data:image/png;base64,MOCK");
    expect(drawImage).toHaveBeenCalledTimes(2);
    expect(scale).toHaveBeenCalledWith(-1, 1);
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
    expect(mockSegmentClose).toHaveBeenCalledTimes(1);
  });
});
