export type CameraStatus =
  | "idle"
  | "requesting"
  | "active"
  | "denied"
  | "unavailable"
  | "error";

export type CameraErrorCode =
  | "PERMISSION_DENIED"
  | "NOT_FOUND"
  | "IN_USE_OR_READABLE"
  | "UNSUPPORTED"
  | "UNKNOWN";

export interface CameraErrorInfo {
  code: CameraErrorCode;
  title: string;
  message: string;
}

export type PoseTrackingStatus =
  | "idle"
  | "loading_model"
  | "ready"
  | "tracking"
  | "no_pose"
  | "error";

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface ViewportDimensions {
  width: number;
  height: number;
}

export interface GarmentTransform {
  position: [number, number, number];
  scale: [number, number, number];
  rotationZ: number;
  visible: boolean;
  confidence: number;
}

export const INITIAL_GARMENT_TRANSFORM: GarmentTransform = {
  position: [0, 0, 0],
  scale: [1, 1, 1],
  rotationZ: 0,
  visible: false,
  confidence: 0,
};
