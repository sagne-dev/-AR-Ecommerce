import type { GarmentTransform } from "@/features/ar-try-on/types/ar";

export function lerp(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

/**
 * Smooths a GarmentTransform in-place to reduce frame-to-frame landmark jitter
 * without allocating new objects inside the 60fps render loop.
 */
export function smoothGarmentTransform(
  current: GarmentTransform,
  target: GarmentTransform,
  alpha = 0.25,
): GarmentTransform {
  if (!target.visible) {
    current.visible = false;
    current.confidence = 0;
    return current;
  }

  if (!current.visible) {
    current.position[0] = target.position[0];
    current.position[1] = target.position[1];
    current.position[2] = target.position[2];
    current.scale[0] = target.scale[0];
    current.scale[1] = target.scale[1];
    current.scale[2] = target.scale[2];
    current.rotationZ = target.rotationZ;
    current.visible = true;
    current.confidence = target.confidence;
    return current;
  }

  current.position[0] = lerp(current.position[0], target.position[0], alpha);
  current.position[1] = lerp(current.position[1], target.position[1], alpha);
  current.position[2] = lerp(current.position[2], target.position[2], alpha);

  current.scale[0] = lerp(current.scale[0], target.scale[0], alpha);
  current.scale[1] = lerp(current.scale[1], target.scale[1], alpha);
  current.scale[2] = lerp(current.scale[2], target.scale[2], alpha);

  current.rotationZ = lerp(current.rotationZ, target.rotationZ, alpha);
  current.visible = true;
  current.confidence = target.confidence;

  return current;
}
