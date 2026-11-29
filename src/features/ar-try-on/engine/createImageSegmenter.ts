import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import { assertBrowserEnvironment } from "@/features/ar-try-on/utils/browser-guard";

const MEDIAPIPE_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const SELFIE_SEGMENTER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";

export interface ImageSegmenterInitResult {
  segmenter: ImageSegmenter;
  delegate: "GPU" | "CPU";
}

/**
 * Initializes MediaPipe ImageSegmenter for foreground person segmentation.
 * Returns null gracefully if unsupported or model loading fails.
 */
export async function createImageSegmenter(): Promise<ImageSegmenterInitResult | null> {
  assertBrowserEnvironment("MediaPipe Image Segmenter");

  try {
    const { FilesetResolver, ImageSegmenter: ImageSegmenterCtor } =
      await import("@mediapipe/tasks-vision");

    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);

    try {
      const segmenter = await ImageSegmenterCtor.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: SELFIE_SEGMENTER_MODEL_URL,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      });
      return { segmenter, delegate: "GPU" };
    } catch {
      const segmenter = await ImageSegmenterCtor.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: SELFIE_SEGMENTER_MODEL_URL,
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      });
      return { segmenter, delegate: "CPU" };
    }
  } catch {
    return null;
  }
}
