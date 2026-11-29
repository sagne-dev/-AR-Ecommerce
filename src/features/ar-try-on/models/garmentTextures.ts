import { CanvasTexture, SRGBColorSpace } from "three";
import type { GarmentStyle } from "@/features/ar-try-on/models/garmentCalibration";

/**
 * Generates a fabric-weave and tailoring-detail CanvasTexture for a given
 * garment style and base color so the 3D overlay looks like real apparel
 * rather than flat untextured geometry.
 */
export function createGarmentFabricTexture(
  baseHex: string,
  style: GarmentStyle,
): CanvasTexture | null {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Base fabric fill
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven fabric grain
  ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
  ctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(0, 0, 0, 0.06)";
  for (let x = 0; x < 512; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Soft vertical shading for torso contour
  const shade = ctx.createLinearGradient(0, 0, 512, 0);
  shade.addColorStop(0, "rgba(0, 0, 0, 0.16)");
  shade.addColorStop(0.25, "rgba(255, 255, 255, 0.05)");
  shade.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
  shade.addColorStop(0.75, "rgba(255, 255, 255, 0.05)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.16)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 512, 512);

  // Tailoring details on front panel (center x = 256)
  ctx.strokeStyle = "rgba(24, 24, 27, 0.35)";
  ctx.fillStyle = "rgba(24, 24, 27, 0.45)";
  ctx.lineWidth = 3;

  if (style === "blazer" || style === "overcoat") {
    // Center lapel V-seam & buttons
    ctx.beginPath();
    ctx.moveTo(210, 40);
    ctx.lineTo(256, 210);
    ctx.lineTo(302, 40);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(256, 210);
    ctx.lineTo(256, 490);
    ctx.stroke();

    for (const by of [250, 320]) {
      ctx.beginPath();
      ctx.arc(256, by, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === "jacket") {
    // Center zip / placket + twin utility chest pockets
    ctx.beginPath();
    ctx.moveTo(256, 40);
    ctx.lineTo(256, 490);
    ctx.stroke();

    ctx.strokeRect(140, 145, 76, 86);
    ctx.strokeRect(296, 145, 76, 86);
    ctx.fillRect(140, 145, 76, 18);
    ctx.fillRect(296, 145, 76, 18);
  } else if (style === "hoodie") {
    // Drawstrings + kangaroo pocket
    ctx.strokeStyle = "rgba(245, 245, 244, 0.65)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(232, 45);
    ctx.lineTo(232, 165);
    ctx.moveTo(280, 45);
    ctx.lineTo(280, 165);
    ctx.stroke();

    ctx.strokeStyle = "rgba(24, 24, 27, 0.3)";
    ctx.lineWidth = 3;
    ctx.strokeRect(160, 330, 192, 110);
  } else if (style === "sweater") {
    // Knit polo placket
    ctx.strokeRect(242, 45, 28, 120);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
