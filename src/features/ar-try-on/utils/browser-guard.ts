/**
 * Runtime guard for browser-only AR/3D APIs (MediaPipe, WebGL, MediaDevices).
 * Prevents accidental execution during Next.js Server-Side Rendering (SSR).
 */
export function isBrowserEnvironment(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

export function assertBrowserEnvironment(featureName: string): void {
  if (!isBrowserEnvironment()) {
    throw new Error(
      `${featureName} requires a browser environment and cannot run during SSR.`,
    );
  }
}
