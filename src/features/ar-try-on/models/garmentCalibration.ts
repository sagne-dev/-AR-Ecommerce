import type { ProductCategorySlug } from "@/features/products/types";

export type GarmentStyle =
  | "blazer"
  | "hoodie"
  | "jacket"
  | "overcoat"
  | "sweater";

export interface GarmentCalibration {
  /** Optional path under public/models/ (e.g. "/models/solene-blazer.glb") */
  modelUrl?: string;
  garmentStyle: GarmentStyle;
  /** Vertical offset relative to torso height */
  collarOffsetY: number;
  /** Multiplier applied to detected shoulder width */
  shoulderWidthRatio: number;
  /** Z-depth offset in world units */
  depthOffset: number;
  /** Sleeve length relative to torso height */
  sleeveLengthRatio: number;
  /** Torso length relative to shoulder-to-hip span */
  torsoLengthRatio: number;
}

const CATEGORY_DEFAULTS: Record<ProductCategorySlug, GarmentCalibration> = {
  blazers: {
    garmentStyle: "blazer",
    collarOffsetY: 0.04,
    shoulderWidthRatio: 1.34,
    depthOffset: 0.02,
    sleeveLengthRatio: 0.58,
    torsoLengthRatio: 1.08,
  },
  hoodies: {
    garmentStyle: "hoodie",
    collarOffsetY: 0.05,
    shoulderWidthRatio: 1.4,
    depthOffset: 0.03,
    sleeveLengthRatio: 0.62,
    torsoLengthRatio: 1.06,
  },
  jackets: {
    garmentStyle: "jacket",
    collarOffsetY: 0.04,
    shoulderWidthRatio: 1.38,
    depthOffset: 0.03,
    sleeveLengthRatio: 0.6,
    torsoLengthRatio: 1.05,
  },
  overcoats: {
    garmentStyle: "overcoat",
    collarOffsetY: 0.06,
    shoulderWidthRatio: 1.44,
    depthOffset: 0.04,
    sleeveLengthRatio: 0.64,
    torsoLengthRatio: 1.32,
  },
  sweaters: {
    garmentStyle: "sweater",
    collarOffsetY: 0.03,
    shoulderWidthRatio: 1.3,
    depthOffset: 0.02,
    sleeveLengthRatio: 0.58,
    torsoLengthRatio: 1.02,
  },
};

export function getGarmentCalibration(
  slug: string,
  category: ProductCategorySlug,
): GarmentCalibration {
  const base = CATEGORY_DEFAULTS[category];
  if (slug === "atelier-camel-overcoat" || slug === "tailored-wool-overcoat") {
    return { ...base, torsoLengthRatio: 1.36 };
  }
  return base;
}
