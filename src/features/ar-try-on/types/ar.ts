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

export interface ArmOccluderTransform {
  position: [number, number, number];
  rotationZ: number;
  length: number;
  radius: number;
  visible: boolean;
}

export interface HeadOccluderTransform {
  position: [number, number, number];
  radius: number;
  visible: boolean;
}

export interface GarmentTransform {
  position: [number, number, number];
  scale: [number, number, number];
  /** [pitchX, yawY, rollZ] in radians */
  rotation: [number, number, number];
  leftSleeveAngle: number;
  rightSleeveAngle: number;
  headOccluder: HeadOccluderTransform;
  leftArmOccluder: ArmOccluderTransform;
  rightArmOccluder: ArmOccluderTransform;
  visible: boolean;
  confidence: number;
}

export interface PoseTelemetry {
  inferenceMs: number;
  renderFps: number;
  confidence: number;
  delegate: "GPU" | "CPU" | null;
  segmentationActive: boolean;
}

export const INITIAL_GARMENT_TRANSFORM: GarmentTransform = {
  position: [0, 0, 0],
  scale: [1, 1, 1],
  rotation: [0, 0, 0],
  leftSleeveAngle: 0.22,
  rightSleeveAngle: -0.22,
  headOccluder: { position: [0, 0, 0], radius: 0.2, visible: false },
  leftArmOccluder: {
    position: [0, 0, 0],
    rotationZ: 0,
    length: 0.5,
    radius: 0.08,
    visible: false,
  },
  rightArmOccluder: {
    position: [0, 0, 0],
    rotationZ: 0,
    length: 0.5,
    radius: 0.08,
    visible: false,
  },
  visible: false,
  confidence: 0,
};
