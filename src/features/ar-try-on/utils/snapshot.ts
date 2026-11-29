/**
 * Composites the live camera <video> and Three.js WebGL <canvas> locally in the
 * browser and returns a PNG data URL. Never uploads or stores footage.
 */
export function captureFittingSnapshot(
  video: HTMLVideoElement,
  webglCanvas: HTMLCanvasElement,
  mirrored = true,
): string {
  const width = video.videoWidth || webglCanvas.width || 720;
  const height = video.videoHeight || webglCanvas.height || 960;

  if (width <= 0 || height <= 0) {
    throw new Error("Camera preview dimensions are not ready for capture.");
  }

  const offscreen = document.createElement("canvas");
  offscreen.width = width;
  offscreen.height = height;

  const ctx = offscreen.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context is unavailable.");
  }

  ctx.save();
  if (mirrored) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();

  ctx.drawImage(webglCanvas, 0, 0, width, height);

  return offscreen.toDataURL("image/png");
}

export function triggerSnapshotDownload(
  dataUrl: string,
  filename = "virtualfit-try-on.png",
): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
