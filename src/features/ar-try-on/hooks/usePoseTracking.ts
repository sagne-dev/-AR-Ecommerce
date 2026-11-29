"use client";

import { useEffect, useRef, useState } from "react";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { calculateGarmentTransform } from "@/features/ar-try-on/calculations/garmentTransforms";
import { createPoseLandmarker } from "@/features/ar-try-on/engine/createPoseLandmarker";
import {
  INITIAL_GARMENT_TRANSFORM,
  type GarmentTransform,
  type PoseTrackingStatus,
} from "@/features/ar-try-on/types/ar";

export interface UsePoseTrackingOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isActive: boolean;
  userScale?: number;
  mirrored?: boolean;
}

export interface UsePoseTrackingResult {
  trackingStatus: PoseTrackingStatus;
  trackingError: string | null;
  transformRef: React.MutableRefObject<GarmentTransform>;
}

export function usePoseTracking({
  videoRef,
  isActive,
  userScale = 1,
  mirrored = true,
}: UsePoseTrackingOptions): UsePoseTrackingResult {
  const [trackingStatus, setTrackingStatus] =
    useState<PoseTrackingStatus>("idle");
  const [trackingError, setTrackingError] = useState<string | null>(null);

  const transformRef = useRef<GarmentTransform>({
    ...INITIAL_GARMENT_TRANSFORM,
  });
  const userScaleRef = useRef(userScale);
  const mirroredRef = useRef(mirrored);

  useEffect(() => {
    userScaleRef.current = userScale;
    mirroredRef.current = mirrored;
  }, [userScale, mirrored]);

  useEffect(() => {
    if (!isActive) {
      transformRef.current = { ...INITIAL_GARMENT_TRANSFORM };
      return;
    }

    let cancelled = false;
    let animationFrameId: number | null = null;
    let landmarker: PoseLandmarker | null = null;
    let lastVideoTime = -1;
    let currentStatus: PoseTrackingStatus = "loading_model";

    const updateStatus = (next: PoseTrackingStatus) => {
      if (currentStatus !== next) {
        currentStatus = next;
        setTrackingStatus(next);
      }
    };

    const runDetectionLoop = () => {
      if (cancelled) return;

      const video = videoRef.current;
      if (
        landmarker &&
        video &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          try {
            const result = landmarker.detectForVideo(video, performance.now());
            const landmarks = result.landmarks?.[0];
            const nextTransform = calculateGarmentTransform({
              landmarks,
              viewport: {
                width: video.clientWidth || video.videoWidth,
                height: video.clientHeight || video.videoHeight,
              },
              userScale: userScaleRef.current,
              mirrored: mirroredRef.current,
            });

            transformRef.current = nextTransform;
            updateStatus(nextTransform.visible ? "tracking" : "no_pose");
          } catch {
            transformRef.current = { ...INITIAL_GARMENT_TRANSFORM };
            updateStatus("no_pose");
          }
        }
      }

      animationFrameId = window.requestAnimationFrame(runDetectionLoop);
    };

    async function init() {
      await Promise.resolve();
      if (cancelled) return;
      setTrackingStatus("loading_model");
      setTrackingError(null);

      try {
        landmarker = await createPoseLandmarker();
        if (cancelled) {
          landmarker.close();
          return;
        }
        updateStatus("ready");
        animationFrameId = window.requestAnimationFrame(runDetectionLoop);
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load pose tracking model.";
        setTrackingError(message);
        updateStatus("error");
      }
    }

    void init();

    return () => {
      cancelled = true;
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
      if (landmarker) {
        landmarker.close();
        landmarker = null;
      }
      transformRef.current = { ...INITIAL_GARMENT_TRANSFORM };
    };
  }, [isActive, videoRef]);

  return {
    trackingStatus: isActive ? trackingStatus : "idle",
    trackingError: isActive ? trackingError : null,
    transformRef,
  };
}
