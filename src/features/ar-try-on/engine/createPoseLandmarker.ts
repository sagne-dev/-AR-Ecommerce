import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { assertBrowserEnvironment } from "@/features/ar-try-on/utils/browser-guard";

const MEDIAPIPE_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const POSE_LANDMARKER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export async function createPoseLandmarker(): Promise<PoseLandmarker> {
  assertBrowserEnvironment("MediaPipe Pose Landmarker");

  const { FilesetResolver, PoseLandmarker: PoseLandmarkerCtor } = await import(
    "@mediapipe/tasks-vision"
  );

  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);

  return PoseLandmarkerCtor.createFromOptions(vision, {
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
}
