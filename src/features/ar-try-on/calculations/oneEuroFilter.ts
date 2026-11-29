import type { GarmentTransform } from "@/features/ar-try-on/types/ar";

/**
 * 1€ (One-Euro) adaptive low-pass filter for real-time pose landmark smoothing.
 * Minimizes jitter when stationary (low minCutoff) while eliminating lag during
 * rapid movement (high beta).
 */
export class OneEuroFilter {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;
  private xPrev: number | null = null;
  private dxPrev = 0;
  private tPrev: number | null = null;

  constructor(minCutoff = 1.2, beta = 0.04, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / dt);
  }

  filter(value: number, timestampSec: number): number {
    if (this.xPrev === null || this.tPrev === null) {
      this.xPrev = value;
      this.tPrev = timestampSec;
      this.dxPrev = 0;
      return value;
    }

    const dt = Math.max(timestampSec - this.tPrev, 1 / 240);
    const dx = (value - this.xPrev) / dt;
    const edx = this.alpha(this.dCutoff, dt) * dx + (1 - this.alpha(this.dCutoff, dt)) * this.dxPrev;

    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    const a = this.alpha(cutoff, dt);
    const filtered = a * value + (1 - a) * this.xPrev;

    this.xPrev = filtered;
    this.dxPrev = edx;
    this.tPrev = timestampSec;

    return filtered;
  }

  reset(): void {
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrev = null;
  }
}

/**
 * Pre-allocated bundle of One-Euro filters for GarmentTransform channels.
 * Performs zero heap allocations inside the 60fps render loop.
 */
export class OneEuroTransformFilter {
  private readonly posX = new OneEuroFilter(1.4, 0.06);
  private readonly posY = new OneEuroFilter(1.4, 0.06);
  private readonly posZ = new OneEuroFilter(1.2, 0.03);
  private readonly scaleX = new OneEuroFilter(1.0, 0.03);
  private readonly scaleY = new OneEuroFilter(1.0, 0.03);
  private readonly scaleZ = new OneEuroFilter(1.0, 0.03);
  private readonly rotX = new OneEuroFilter(1.2, 0.04);
  private readonly rotY = new OneEuroFilter(1.2, 0.05);
  private readonly rotZ = new OneEuroFilter(1.4, 0.05);
  private readonly leftSleeve = new OneEuroFilter(1.6, 0.07);
  private readonly rightSleeve = new OneEuroFilter(1.6, 0.07);

  filterInPlace(
    target: GarmentTransform,
    out: GarmentTransform,
    timestampSec: number,
  ): GarmentTransform {
    if (!target.visible) {
      out.visible = false;
      out.confidence = 0;
      this.reset();
      return out;
    }

    out.position[0] = this.posX.filter(target.position[0], timestampSec);
    out.position[1] = this.posY.filter(target.position[1], timestampSec);
    out.position[2] = this.posZ.filter(target.position[2], timestampSec);

    out.scale[0] = this.scaleX.filter(target.scale[0], timestampSec);
    out.scale[1] = this.scaleY.filter(target.scale[1], timestampSec);
    out.scale[2] = this.scaleZ.filter(target.scale[2], timestampSec);

    out.rotation[0] = this.rotX.filter(target.rotation[0], timestampSec);
    out.rotation[1] = this.rotY.filter(target.rotation[1], timestampSec);
    out.rotation[2] = this.rotZ.filter(target.rotation[2], timestampSec);

    out.leftSleeveAngle = this.leftSleeve.filter(
      target.leftSleeveAngle,
      timestampSec,
    );
    out.rightSleeveAngle = this.rightSleeve.filter(
      target.rightSleeveAngle,
      timestampSec,
    );

    out.headOccluder = target.headOccluder;
    out.leftArmOccluder = target.leftArmOccluder;
    out.rightArmOccluder = target.rightArmOccluder;
    out.visible = true;
    out.confidence = target.confidence;

    return out;
  }

  reset(): void {
    this.posX.reset();
    this.posY.reset();
    this.posZ.reset();
    this.scaleX.reset();
    this.scaleY.reset();
    this.scaleZ.reset();
    this.rotX.reset();
    this.rotY.reset();
    this.rotZ.reset();
    this.leftSleeve.reset();
    this.rightSleeve.reset();
  }
}
