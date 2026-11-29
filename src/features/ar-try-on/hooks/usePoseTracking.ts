"use client";

import { useEffect, useRef, useState } from "react";
import type { ImageSegmenter, PoseLandmarker } from "@mediapipe/tasks-vision";
import { calculateGarmentTransform } from "@/features/ar-try-on/calculations/garmentTransforms";
import { createImageSegmenter } from "@/features/ar-try-on/engine/createImageSegmenter";
import { createPoseLandmarker } from "@/features/ar-try-on/engine/createPoseLandmarker";
import type { GarmentCalibration } from "@/features/ar-try-on/models/garmentCalibration";
import {
  INITIAL_GARMENT_TRANSFORM,
  type GarmentTransform,
  type PoseTelemetry,
  type PoseTrackingStatus,
} from "@/features/ar-try-on/types/ar";

const MIN_INFERENCE_INTERVAL_MS = 33; // Cap inference at ~30 FPS so 60 FPS WebGL stays smooth

export interface UsePoseTrackingOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isActive: boolean;
  userScale?: number;
  mirrored?: boolean;
  calibration?: GarmentCalibration;
}

export interface UsePoseTrackingResult {
  trackingStatus: PoseTrackingStatus;
  trackingError: string | null;
  transformRef: React.MutableRefObject<GarmentTransform>;
  telemetryRef: React.MutableRefObject<PoseTelemetry>;
}

export function usePoseTracking({
  videoRef,
  isActive,
  userScale = 1,
  mirrored = true,
  calibration,
}: UsePoseTrackingOptions): UsePoseTrackingResult {
  const [trackingStatus, setTrackingStatus] =
    useState<PoseTrackingStatus>("idle");
  const [trackingError, setTrackingError] = useState<string | null>(null);

  const transformRef = useRef<GarmentTransform>({
    ...INITIAL_GARMENT_TRANSFORM,
  });
  const telemetryRef = useRef<PoseTelemetry>({
    inferenceMs: 0,
    renderFps: 0,
    confidence: 0,
    delegate: null,
    segmentationActive: false,
  });

  const userScaleRef = useRef(userScale);
  const mirroredRef = useRef(mirrored);
  const calibrationRef = useRef(calibration);

  useEffect(() => {
    userScaleRef.current = userScale;
    mirroredRef.current = mirrored;
    calibrationRef.current = calibration;
  }, [userScale, mirrored, calibration]);

  useEffect(() => {
    const telemetry = telemetryRef.current;

    if (!isActive) {
      transformRef.current = { ...INITIAL_GARMENT_TRANSFORM };
      telemetry.confidence = 0;
      telemetry.inferenceMs = 0;
      return;
    }

    let cancelled = false;
    let animationFrameId: number | null = null;
    let landmarker: PoseLandmarker | null = null;
    let segmenter: ImageSegmenter | null = null;
    let lastVideoTime = -1;
    let lastInferenceTimestamp = 0;
    let frameCounter = 0;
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
      const now = performance.now();

      if (
        landmarker &&
        video &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        now - lastInferenceTimestamp >= MIN_INFERENCE_INTERVAL_MS
      ) {
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          lastInferenceTimestamp = now;

          try {
            const t0 = performance.now();
            const result = landmarker.detectForVideo(video, t0);
            frameCounter += 1;

            // Run lightweight ImageSegmenter every 3rd inference frame when supported
            if (segmenter && frameCounter % 3 === 0) {
              const segResult = segmenter.segmentForVideo(video, t0);
              segResult.close();
            }
            const t1 = performance.now();

            const landmarks = result.landmarks?.[0];
            const worldLandmarks = result.worldLandmarks?.[0];

            const nextTransform = calculateGarmentTransform({
              landmarks,
              worldLandmarks,
              viewport: {
                width: video.clientWidth || video.videoWidth,
                height: video.clientHeight || video.videoHeight,
              },
              userScale: userScaleRef.current,
              mirrored: mirroredRef.current,
              calibration: calibrationRef.current,
            });

            transformRef.current = nextTransform;
            telemetryRef.current.inferenceMs = t1 - t0;
            telemetryRef.current.confidence = nextTransform.confidence;
            updateStatus(nextTransform.visible ? "tracking" : "no_pose");
          } catch {
            transformRef.current = { ...INITIAL_GARMENT_TRANSFORM };
            telemetryRef.current.confidence = 0;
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
        const initResult = await createPoseLandmarker();
        if (cancelled) {
          initResult.landmarker.close();
          return;
        }
        landmarker = initResult.landmarker;
        telemetryRef.current.delegate = initResult.delegate;
        updateStatus("ready");
        animationFrameId = window.requestAnimationFrame(runDetectionLoop);

        // Load ImageSegmenter in the background so PoseLandmarker starts immediately
        void createImageSegmenter().then((segInit) => {
          if (cancelled) {
            segInit?.segmenter.close();
            return;
          }
          segmenter = segInit?.segmenter ?? null;
          telemetryRef.current.segmentationActive = segmenter !== null;
        });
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
      if (segmenter) {
        segmenter.close();
        segmenter = null;
      }
      transformRef.current = { ...INITIAL_GARMENT_TRANSFORM };
      telemetry.delegate = null;
      telemetry.segmentationActive = false;
    };
  }, [isActive, videoRef]);

  return {
    trackingStatus: isActive ? trackingStatus : "idle",
    trackingError: isActive ? trackingError : null,
    transformRef,
    telemetryRef,
  };
}
