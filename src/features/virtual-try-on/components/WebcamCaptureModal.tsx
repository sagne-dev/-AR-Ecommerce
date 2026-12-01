"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  mapWebcamError,
  resizeAndCompressCanvas,
} from "@/features/virtual-try-on/utils/image-processing";

interface WebcamCaptureModalProps {
  onCapture: (dataUrl: string) => void;
  onCancel: () => void;
}

export function WebcamCaptureModal({
  onCapture,
  onCancel,
}: WebcamCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<"requesting" | "ready" | "error">(
    "requesting",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initCamera() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        setStatus("error");
        setErrorMessage(
          "Webcam capture requires a modern browser over HTTPS or localhost.",
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } },
          audio: false,
        });

        if (cancelled) {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          setStatus("error");
          setErrorMessage("The camera preview could not be initialized.");
          return;
        }

        video.srcObject = stream;
        // Wait for metadata before enabling capture. Without this, some browsers
        // report zero videoWidth/videoHeight immediately after play() resolves.
        if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
          await new Promise<void>((resolve, reject) => {
            const handleMetadata = () => {
              cleanup();
              resolve();
            };
            const handleError = () => {
              cleanup();
              reject(new Error("Camera preview metadata could not be loaded."));
            };
            const cleanup = () => {
              video.removeEventListener("loadedmetadata", handleMetadata);
              video.removeEventListener("error", handleError);
            };
            video.addEventListener("loadedmetadata", handleMetadata, {
              once: true,
            });
            video.addEventListener("error", handleError, { once: true });
          });
        }
        await video.play();
        if (cancelled) return;
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setErrorMessage(mapWebcamError(err));
      }
    }

    void initCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [stopStream]);

  function handleCapture() {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) return;

    const dataUrl = resizeAndCompressCanvas(
      video,
      video.videoWidth,
      video.videoHeight,
      true,
    );
    stopStream();
    onCapture(dataUrl);
  }

  function handleCancel() {
    stopStream();
    onCancel();
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-900">
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="Webcam capture preview"
          className={`h-full w-full -scale-x-100 object-cover ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />

        {status === "requesting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-50 p-4 text-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
            <p className="mt-2 text-xs font-medium text-zinc-800">
              Starting camera...
            </p>
          </div>
        )}

        {status === "error" && errorMessage && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-50 p-4 text-center"
          >
            <p className="text-xs leading-relaxed text-zinc-700">
              {errorMessage}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCapture}
          disabled={status !== "ready"}
          className="flex-1 rounded-full bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          Capture Photo
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-900"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
