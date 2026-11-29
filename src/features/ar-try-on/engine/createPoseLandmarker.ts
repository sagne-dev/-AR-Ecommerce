import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { assertBrowserEnvironment } from "@/features/ar-try-on/utils/browser-guard";

const MEDIAPIPE_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const POSE_LANDMARKER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export interface PoseLandmarkerInitResult {
  landmarker: PoseLandmarker;
  delegate: "GPU" | "CPU";
}

export async function createPoseLandmarker(): Promise<PoseLandmarkerInitResult> {
  assertBrowserEnvironment("MediaPipe Pose Landmarker");

  const { FilesetResolver, PoseLandmarker: PoseLandmarkerCtor } = await import(
    "@mediapipe/tasks-vision"
  );

  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);

  try {
    const landmarker = await PoseLandmarkerCtor.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: POSE_LANDMARKER_MODEL_URL,
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    return { landmarker, delegate: "GPU" };
  } catch {
    // Fallback to CPU delegate if WebGL/GPU delegate is unavailable
    const landmarker = await PoseLandmarkerCtor.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: POSE_LANDMARKER_MODEL_URL,
        delegate: "CPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    return { landmarker, delegate: "CPU" };
  }
}
