import type { CameraErrorInfo } from "@/features/ar-try-on/types/ar";

export function mapCameraError(error: unknown): CameraErrorInfo {
  if (error instanceof Error) {
    const name = error.name;
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return {
        code: "PERMISSION_DENIED",
        title: "Camera Permission Denied",
        message:
          "Camera access was blocked. Please allow camera permission in your browser settings and try again.",
      };
    }

    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return {
        code: "NOT_FOUND",
        title: "No Camera Found",
        message:
          "No webcam or camera device was detected on this device. Connect a camera and try again.",
      };
    }

    if (
      name === "NotReadableError" ||
      name === "TrackStartError" ||
      name === "OverconstrainedError"
    ) {
      return {
        code: "IN_USE_OR_READABLE",
        title: "Camera Unavailable",
        message:
          "Your camera could not be started. It may be in use by another application.",
      };
    }
  }

  return {
    code: "UNKNOWN",
    title: "Camera Initialization Failed",
    message:
      "An unexpected error occurred while starting the camera. Please check your device permissions and try again.",
  };
}

export function getUnsupportedCameraError(): CameraErrorInfo {
  return {
    code: "UNSUPPORTED",
    title: "Camera Not Supported",
    message:
      "Live camera access requires a modern browser over HTTPS or localhost.",
  };
}
