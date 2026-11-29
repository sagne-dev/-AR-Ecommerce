"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CameraErrorInfo, CameraStatus } from "@/features/ar-try-on/types/ar";
import {
  getUnsupportedCameraError,
  mapCameraError,
} from "@/features/ar-try-on/utils/cameraErrors";

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  error: CameraErrorInfo | null;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
}

export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isRequestingRef = useRef(false);

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraErrorInfo | null>(null);

  const stopTracks = useCallback((stream: MediaStream | null) => {
    if (!stream) return;
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopTracks(streamRef.current);
    streamRef.current = null;
    isRequestingRef.current = false;

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setStatus("idle");
    setError(null);
  }, [stopTracks]);

  const startCamera = useCallback(async () => {
    if (isRequestingRef.current || streamRef.current) {
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setStatus("unavailable");
      setError(getUnsupportedCameraError());
      return;
    }

    isRequestingRef.current = true;
    setStatus("requesting");
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      // If unmounted or stopped while awaiting permission, clean up immediately
      if (!isRequestingRef.current) {
        stopTracks(stream);
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      setStatus("active");
    } catch (err) {
      stopTracks(streamRef.current);
      streamRef.current = null;

      const mapped = mapCameraError(err);
      setError(mapped);
      if (mapped.code === "PERMISSION_DENIED") {
        setStatus("denied");
      } else if (mapped.code === "NOT_FOUND" || mapped.code === "UNSUPPORTED") {
        setStatus("unavailable");
      } else {
        setStatus("error");
      }
    } finally {
      isRequestingRef.current = false;
    }
  }, [stopTracks]);

  useEffect(() => {
    return () => {
      isRequestingRef.current = false;
      stopTracks(streamRef.current);
      streamRef.current = null;
    };
  }, [stopTracks]);

  return {
    videoRef,
    status,
    error,
    startCamera,
    stopCamera,
  };
}
