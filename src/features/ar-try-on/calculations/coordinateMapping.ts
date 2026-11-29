import type { ViewportDimensions } from "@/features/ar-try-on/types/ar";

/**
 * Scene dimensions at z = 0 for a perspective camera with fov = 45deg at z = 5.
 * visibleHeight = 2 * tan(fov / 2) * distance
 */
export const SCENE_CAMERA_Z = 5;
export const SCENE_CAMERA_FOV_DEG = 45;

export function getSceneBoundsAtZero(viewport: ViewportDimensions): {
  worldWidth: number;
  worldHeight: number;
} {
  const safeHeight = viewport.height > 0 ? viewport.height : 1;
  const aspect = (viewport.width > 0 ? viewport.width : 1) / safeHeight;
  const fovRad = (SCENE_CAMERA_FOV_DEG * Math.PI) / 180;
  const worldHeight = 2 * Math.tan(fovRad / 2) * SCENE_CAMERA_Z;
  const worldWidth = worldHeight * aspect;

  return { worldWidth, worldHeight };
}

/**
 * Converts normalized MediaPipe image coordinates (x, y in [0, 1], top-left origin)
 * into Three.js world coordinates at z = 0 (center origin, +Y up).
 * When `mirrored` is true (selfie preview), X is flipped so the 3D overlay
 * stays aligned with the mirrored <video> element.
 */
export function landmarkToWorld(
  normX: number,
  normY: number,
  viewport: ViewportDimensions,
  mirrored = true,
): [number, number, number] {
  const { worldWidth, worldHeight } = getSceneBoundsAtZero(viewport);
  const effectiveX = mirrored ? 1 - normX : normX;

  const worldX = (effectiveX - 0.5) * worldWidth;
  const worldY = (0.5 - normY) * worldHeight;

  return [worldX, worldY, 0];
}
