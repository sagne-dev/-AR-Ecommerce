const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10MB raw file limit
const MAX_DIMENSION_PX = 1024;

export function validateCustomerImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return "Please select a JPG, JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    return "Image file must be smaller than 10MB.";
  }
  if (file.size === 0) {
    return "Selected file is empty.";
  }
  return null;
}

export function resizeAndCompressCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  sourceWidth: number,
  sourceHeight: number,
  mirrored = false,
): string {
  const scale = Math.min(
    1,
    MAX_DIMENSION_PX / Math.max(sourceWidth, sourceHeight, 1),
  );
  const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
  const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  if (mirrored) {
    ctx.translate(targetWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL("image/jpeg", 0.86);
}

export function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (typeof rawDataUrl !== "string") {
        reject(new Error("Could not decode image file."));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          const compressed = resizeAndCompressCanvas(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            false,
          );
          resolve(compressed);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function mapWebcamError(error: unknown): string {
  if (error instanceof Error) {
    if (
      error.name === "NotAllowedError" ||
      error.name === "PermissionDeniedError"
    ) {
      return "Camera permission was denied. Please allow camera access or upload a photo instead.";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "No camera was found on this device. Please upload a photo instead.";
    }
    if (
      error.name === "NotReadableError" ||
      error.name === "TrackStartError" ||
      error.name === "OverconstrainedError"
    ) {
      return "Camera is currently unavailable or in use by another application.";
    }
  }
  return "Unable to access camera. Please upload a photo instead.";
}
