import { landmarkToWorld } from "@/features/ar-try-on/calculations/coordinateMapping";
import {
  INITIAL_GARMENT_TRANSFORM,
  type GarmentTransform,
  type NormalizedLandmark,
  type ViewportDimensions,
} from "@/features/ar-try-on/types/ar";

// MediaPipe Pose Landmark indices
const LEFT_SHOULDER = 11;
const RIGHT_SHOULDER = 12;
const LEFT_HIP = 23;
const RIGHT_HIP = 24;

const MIN_VISIBILITY = 0.4;

function isValidLandmark(landmark: NormalizedLandmark | undefined): landmark is NormalizedLandmark {
  if (!landmark) return false;
  if (
    !Number.isFinite(landmark.x) ||
    !Number.isFinite(landmark.y) ||
    landmark.x < -0.1 ||
    landmark.x > 1.1 ||
    landmark.y < -0.1 ||
    landmark.y > 1.1
  ) {
    return false;
  }
  if (landmark.visibility !== undefined && landmark.visibility < MIN_VISIBILITY) {
    return false;
  }
  return true;
}

export interface CalculateGarmentTransformOptions {
  landmarks: NormalizedLandmark[] | undefined;
  viewport: ViewportDimensions;
  userScale?: number;
  mirrored?: boolean;
}

/**
 * Estimates an upper-body garment overlay transform from MediaPipe pose landmarks.
 * Uses shoulders for width, horizontal center, and tilt; uses hips (when visible)
 * to refine vertical torso height.
 */
export function calculateGarmentTransform({
  landmarks,
  viewport,
  userScale = 1,
  mirrored = true,
}: CalculateGarmentTransformOptions): GarmentTransform {
  if (!landmarks || landmarks.length === 0) {
    return { ...INITIAL_GARMENT_TRANSFORM };
  }

  const leftShoulder = landmarks[LEFT_SHOULDER];
  const rightShoulder = landmarks[RIGHT_SHOULDER];

  if (!isValidLandmark(leftShoulder) || !isValidLandmark(rightShoulder)) {
    return { ...INITIAL_GARMENT_TRANSFORM };
  }

  const leftShoulderWorld = landmarkToWorld(
    leftShoulder.x,
    leftShoulder.y,
    viewport,
    mirrored,
  );
  const rightShoulderWorld = landmarkToWorld(
    rightShoulder.x,
    rightShoulder.y,
    viewport,
    mirrored,
  );

  const shoulderMidX = (leftShoulderWorld[0] + rightShoulderWorld[0]) / 2;
  const shoulderMidY = (leftShoulderWorld[1] + rightShoulderWorld[1]) / 2;

  const dx = leftShoulderWorld[0] - rightShoulderWorld[0];
  const dy = leftShoulderWorld[1] - rightShoulderWorld[1];
  const shoulderWidthWorld = Math.hypot(dx, dy);

  if (shoulderWidthWorld < 0.05) {
    return { ...INITIAL_GARMENT_TRANSFORM };
  }

  // Normalize angle so upright shoulders give ~0 rad rotation
  let rotationZ = Math.atan2(dy, dx);
  if (rotationZ > Math.PI / 2) rotationZ -= Math.PI;
  if (rotationZ < -Math.PI / 2) rotationZ += Math.PI;

  const leftHip = landmarks[LEFT_HIP];
  const rightHip = landmarks[RIGHT_HIP];

  let torsoHeightWorld = shoulderWidthWorld * 1.35;
  let centerY = shoulderMidY - torsoHeightWorld * 0.45;

  if (isValidLandmark(leftHip) && isValidLandmark(rightHip)) {
    const leftHipWorld = landmarkToWorld(leftHip.x, leftHip.y, viewport, mirrored);
    const rightHipWorld = landmarkToWorld(rightHip.x, rightHip.y, viewport, mirrored);
    const hipMidY = (leftHipWorld[1] + rightHipWorld[1]) / 2;
    const measuredTorso = Math.abs(shoulderMidY - hipMidY);
    if (measuredTorso > 0.1) {
      torsoHeightWorld = measuredTorso * 1.08;
      centerY = (shoulderMidY + hipMidY) / 2;
    }
  }

  const widthScale = shoulderWidthWorld * 1.32 * userScale;
  const heightScale = torsoHeightWorld * userScale;

  const confidence = Math.min(
    leftShoulder.visibility ?? 1,
    rightShoulder.visibility ?? 1,
  );

  return {
    position: [shoulderMidX, centerY, 0],
    scale: [widthScale, heightScale, widthScale * 0.55],
    rotationZ,
    visible: true,
    confidence,
  };
}
