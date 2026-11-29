import { landmarkToWorld } from "@/features/ar-try-on/calculations/coordinateMapping";
import type { GarmentCalibration } from "@/features/ar-try-on/models/garmentCalibration";
import {
  INITIAL_GARMENT_TRANSFORM,
  type ArmOccluderTransform,
  type GarmentTransform,
  type NormalizedLandmark,
  type ViewportDimensions,
} from "@/features/ar-try-on/types/ar";

// MediaPipe Pose Landmark indices
const NOSE = 0;
const LEFT_SHOULDER = 11;
const RIGHT_SHOULDER = 12;
const LEFT_ELBOW = 13;
const RIGHT_ELBOW = 14;
const LEFT_WRIST = 15;
const RIGHT_WRIST = 16;
const LEFT_HIP = 23;
const RIGHT_HIP = 24;

const MIN_VISIBILITY = 0.4;

function isValidLandmark(
  landmark: NormalizedLandmark | undefined,
): landmark is NormalizedLandmark {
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

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function computeArmOccluder(
  shoulderWorld: [number, number, number],
  elbow: NormalizedLandmark | undefined,
  wrist: NormalizedLandmark | undefined,
  viewport: ViewportDimensions,
  mirrored: boolean,
  shoulderZWorld: number,
  elbowZWorld: number,
  torsoDepth: number,
): ArmOccluderTransform {
  if (!isValidLandmark(elbow)) {
    return {
      position: [0, 0, 0],
      rotationZ: 0,
      length: 0.4,
      radius: 0.08,
      visible: false,
    };
  }

  const endLandmark = isValidLandmark(wrist) ? wrist : elbow;
  const elbowWorld = landmarkToWorld(elbow.x, elbow.y, viewport, mirrored);
  const endWorld = landmarkToWorld(
    endLandmark.x,
    endLandmark.y,
    viewport,
    mirrored,
  );

  const midX = (elbowWorld[0] + endWorld[0]) / 2;
  const midY = (elbowWorld[1] + endWorld[1]) / 2;
  const dx = endWorld[0] - shoulderWorld[0];
  const dy = endWorld[1] - shoulderWorld[1];
  const armDx = endWorld[0] - elbowWorld[0];
  const armDy = endWorld[1] - elbowWorld[1];
  const length = Math.max(Math.hypot(armDx, armDy), Math.hypot(dx, dy) * 0.5);
  const rotationZ = Math.atan2(armDy || dy, armDx || dx) - Math.PI / 2;

  // MediaPipe z is negative toward the camera; place occluder in front of garment when arm is forward
  const isForward = elbowZWorld < shoulderZWorld - 0.04;
  const occluderZ = isForward ? torsoDepth * 0.65 : -torsoDepth * 0.6;

  return {
    position: [midX, midY, occluderZ],
    rotationZ,
    length: Math.max(length, 0.2),
    radius: Math.max(length * 0.16, 0.06),
    visible: isForward,
  };
}

export interface CalculateGarmentTransformOptions {
  landmarks: NormalizedLandmark[] | undefined;
  worldLandmarks?: NormalizedLandmark[] | undefined;
  viewport: ViewportDimensions;
  userScale?: number;
  mirrored?: boolean;
  calibration?: GarmentCalibration;
}

/**
 * Calculates articulated 3D garment transforms (position, scale, 3D pitch/yaw/roll,
 * left/right sleeve angles, and depth occluders) from MediaPipe 2D + 3D landmarks.
 */
export function calculateGarmentTransform({
  landmarks,
  worldLandmarks,
  viewport,
  userScale = 1,
  mirrored = true,
  calibration,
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

  // 1. Roll (Z tilt) from 2D shoulder slope
  let rollZ = Math.atan2(dy, dx);
  if (rollZ > Math.PI / 2) rollZ -= Math.PI;
  if (rollZ < -Math.PI / 2) rollZ += Math.PI;

  // 2. Yaw (Y turn) & Pitch (X lean) from 3D worldLandmarks when available
  let yawY = 0;
  let pitchX = 0;
  const wLeftShoulder = worldLandmarks?.[LEFT_SHOULDER];
  const wRightShoulder = worldLandmarks?.[RIGHT_SHOULDER];
  const wLeftHip = worldLandmarks?.[LEFT_HIP];
  const wRightHip = worldLandmarks?.[RIGHT_HIP];

  if (wLeftShoulder && wRightShoulder) {
    const wDx = wLeftShoulder.x - wRightShoulder.x;
    const wDz = wLeftShoulder.z - wRightShoulder.z;
    const rawYaw = Math.atan2(wDz, Math.max(Math.abs(wDx), 0.05));
    yawY = clamp(mirrored ? -rawYaw : rawYaw, -0.75, 0.75);

    if (wLeftHip && wRightHip) {
      const shoulderMidZ = (wLeftShoulder.z + wRightShoulder.z) / 2;
      const hipMidZ = (wLeftHip.z + wRightHip.z) / 2;
      const torsoSpanY = Math.abs(
        (wLeftShoulder.y + wRightShoulder.y) / 2 -
          (wLeftHip.y + wRightHip.y) / 2,
      );
      if (torsoSpanY > 0.1) {
        pitchX = clamp(
          Math.atan2(shoulderMidZ - hipMidZ, torsoSpanY) * 0.6,
          -0.45,
          0.45,
        );
      }
    }
  }

  // 3. Torso vertical placement and height
  const leftHip = landmarks[LEFT_HIP];
  const rightHip = landmarks[RIGHT_HIP];
  const torsoRatio = calibration?.torsoLengthRatio ?? 1.08;

  let torsoHeightWorld = shoulderWidthWorld * 1.35 * (torsoRatio / 1.08);
  let centerY = shoulderMidY - torsoHeightWorld * 0.45;

  if (isValidLandmark(leftHip) && isValidLandmark(rightHip)) {
    const leftHipWorld = landmarkToWorld(
      leftHip.x,
      leftHip.y,
      viewport,
      mirrored,
    );
    const rightHipWorld = landmarkToWorld(
      rightHip.x,
      rightHip.y,
      viewport,
      mirrored,
    );
    const hipMidY = (leftHipWorld[1] + rightHipWorld[1]) / 2;
    const measuredTorso = Math.abs(shoulderMidY - hipMidY);
    if (measuredTorso > 0.1) {
      torsoHeightWorld = measuredTorso * torsoRatio;
      centerY = (shoulderMidY + hipMidY) / 2 - (torsoRatio - 1.08) * measuredTorso * 0.35;
    }
  }

  centerY += (calibration?.collarOffsetY ?? 0.04) * torsoHeightWorld;

  const widthRatio = calibration?.shoulderWidthRatio ?? 1.35;
  const widthScale = shoulderWidthWorld * widthRatio * userScale;
  const heightScale = torsoHeightWorld * userScale;
  const depthScale = widthScale * 0.5;
  const depthOffset = calibration?.depthOffset ?? 0.02;

  // 4. Articulated left/right sleeve angles from shoulder-to-elbow landmarks
  let leftSleeveAngle = 0.2;
  let rightSleeveAngle = -0.2;

  const leftElbow = landmarks[LEFT_ELBOW];
  if (isValidLandmark(leftElbow)) {
    const leftElbowWorld = landmarkToWorld(
      leftElbow.x,
      leftElbow.y,
      viewport,
      mirrored,
    );
    const sDx = leftElbowWorld[0] - leftShoulderWorld[0];
    const sDy = leftElbowWorld[1] - leftShoulderWorld[1];
    // Downward arm = 0 rad; outward/upward rotates relative to -Y axis
    leftSleeveAngle = clamp(Math.atan2(sDx, -sDy), -1.4, 1.4);
  }

  const rightElbow = landmarks[RIGHT_ELBOW];
  if (isValidLandmark(rightElbow)) {
    const rightElbowWorld = landmarkToWorld(
      rightElbow.x,
      rightElbow.y,
      viewport,
      mirrored,
    );
    const sDx = rightElbowWorld[0] - rightShoulderWorld[0];
    const sDy = rightElbowWorld[1] - rightShoulderWorld[1];
    rightSleeveAngle = clamp(Math.atan2(sDx, -sDy), -1.4, 1.4);
  }

  // 5. Depth occluders (head/chin & foreground arms)
  const nose = landmarks[NOSE];
  const headRadius = widthScale * 0.22;
  const headOccluder = isValidLandmark(nose)
    ? {
        position: [
          shoulderMidX,
          shoulderMidY + headRadius * 0.85,
          depthOffset + depthScale * 0.25,
        ] as [number, number, number],
        radius: headRadius,
        visible: true,
      }
    : {
        position: [0, 0, 0] as [number, number, number],
        radius: headRadius,
        visible: false,
      };

  const leftArmOccluder = computeArmOccluder(
    leftShoulderWorld,
    leftElbow,
    landmarks[LEFT_WRIST],
    viewport,
    mirrored,
    wLeftShoulder?.z ?? leftShoulder.z,
    worldLandmarks?.[LEFT_ELBOW]?.z ?? leftElbow?.z ?? 0,
    depthScale,
  );

  const rightArmOccluder = computeArmOccluder(
    rightShoulderWorld,
    rightElbow,
    landmarks[RIGHT_WRIST],
    viewport,
    mirrored,
    wRightShoulder?.z ?? rightShoulder.z,
    worldLandmarks?.[RIGHT_ELBOW]?.z ?? rightElbow?.z ?? 0,
    depthScale,
  );

  const confidence = Math.min(
    leftShoulder.visibility ?? 1,
    rightShoulder.visibility ?? 1,
  );

  return {
    position: [shoulderMidX, centerY, depthOffset],
    scale: [widthScale, heightScale, depthScale],
    rotation: [pitchX, yawY, rollZ],
    leftSleeveAngle,
    rightSleeveAngle,
    headOccluder,
    leftArmOccluder,
    rightArmOccluder,
    visible: true,
    confidence,
  };
}
