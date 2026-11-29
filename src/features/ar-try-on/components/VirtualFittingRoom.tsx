"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AiPhotoTryOnPanel } from "@/features/ar-try-on/components/AiPhotoTryOnPanel";
import { useCamera } from "@/features/ar-try-on/hooks/useCamera";
import { usePoseTracking } from "@/features/ar-try-on/hooks/usePoseTracking";
import { getGarmentCalibration } from "@/features/ar-try-on/models/garmentCalibration";
import type {
  PoseTelemetry,
  PoseTrackingStatus,
} from "@/features/ar-try-on/types/ar";
import {
  captureFittingSnapshot,
  triggerSnapshotDownload,
} from "@/features/ar-try-on/utils/snapshot";
import { MOCK_PRODUCTS } from "@/features/products/data/mock-products";
import type { ProductCategorySlug } from "@/features/products/types";
import { formatPrice } from "@/lib/format";

const ARGarmentScene = dynamic(
  () =>
    import("@/features/ar-try-on/components/ARGarmentScene").then(
      (mod) => mod.ARGarmentScene,
    ),
  { ssr: false },
);

const InSpaceGarmentViewer = dynamic(
  () =>
    import("@/features/ar-try-on/components/InSpaceGarmentViewer").then(
      (mod) => mod.InSpaceGarmentViewer,
    ),
  { ssr: false },
);

type TryOnMode = "live-ar" | "in-space" | "ai-photo";

const CATEGORY_TABS: Array<{ label: string; value: ProductCategorySlug | "all" }> = [
  { label: "All", value: "all" },
  { label: "Jackets", value: "jackets" },
  { label: "Sweaters", value: "sweaters" },
  { label: "Hoodies", value: "hoodies" },
  { label: "Overcoats", value: "overcoats" },
  { label: "Blazers", value: "blazers" },
];

const SIZE_PRESETS: Array<{ label: "S" | "M" | "L" | "XL"; scale: number }> = [
  { label: "S", scale: 0.9 },
  { label: "M", scale: 1.0 },
  { label: "L", scale: 1.1 },
  { label: "XL", scale: 1.2 },
];

interface VirtualFittingRoomProps {
  initialProductSlug?: string;
}

function getTrackingLabel(status: PoseTrackingStatus): string {
  switch (status) {
    case "loading_model":
      return "Loading pose model...";
    case "ready":
      return "Pose model ready";
    case "tracking":
      return "Articulated tracking active";
    case "no_pose":
      return "Step into frame";
    case "error":
      return "Pose model unavailable";
    default:
      return "Camera idle";
  }
}

export function VirtualFittingRoom({
  initialProductSlug,
}: VirtualFittingRoomProps) {
  const initialIndex = Math.max(
    0,
    MOCK_PRODUCTS.findIndex((p) => p.slug === initialProductSlug),
  );

  const [selectedSlug, setSelectedSlug] = useState<string>(
    MOCK_PRODUCTS[initialIndex]?.slug ?? MOCK_PRODUCTS[0]!.slug,
  );
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState<
    ProductCategorySlug | "all"
  >("all");
  const [garmentScale, setGarmentScale] = useState(1);
  const [tryOnMode, setTryOnMode] = useState<TryOnMode>("live-ar");
  const [showTelemetry, setShowTelemetry] = useState(false);
  const [telemetryDisplay, setTelemetryDisplay] = useState<PoseTelemetry>({
    inferenceMs: 0,
    renderFps: 0,
    confidence: 0,
    delegate: null,
    segmentationActive: false,
  });
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);

  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const {
    videoRef,
    status: cameraStatus,
    error: cameraError,
    startCamera,
    stopCamera,
  } = useCamera();

  const isCameraActive = cameraStatus === "active";

  const selectedProduct = useMemo(
    () =>
      MOCK_PRODUCTS.find((p) => p.slug === selectedSlug) ?? MOCK_PRODUCTS[0]!,
    [selectedSlug],
  );

  const calibration = useMemo(
    () =>
      getGarmentCalibration(selectedProduct.slug, selectedProduct.category),
    [selectedProduct.slug, selectedProduct.category],
  );

  const { trackingStatus, trackingError, transformRef, telemetryRef } =
    usePoseTracking({
      videoRef,
      isActive: isCameraActive,
      userScale: garmentScale,
      mirrored: true,
      calibration,
    });

  // Poll telemetry at 4Hz only when HUD is toggled on
  useEffect(() => {
    if (!showTelemetry || !isCameraActive) return;
    const intervalId = window.setInterval(() => {
      setTelemetryDisplay({ ...telemetryRef.current });
    }, 250);
    return () => window.clearInterval(intervalId);
  }, [showTelemetry, isCameraActive, telemetryRef]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "all") return MOCK_PRODUCTS;
    return MOCK_PRODUCTS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const currentListIndex = filteredProducts.findIndex(
    (p) => p.slug === selectedProduct.slug,
  );

  function selectProduct(slug: string) {
    setSelectedSlug(slug);
    setSelectedColorIndex(0);
  }

  function handlePrevGarment() {
    if (filteredProducts.length === 0) return;
    const prevIdx =
      currentListIndex <= 0
        ? filteredProducts.length - 1
        : currentListIndex - 1;
    selectProduct(filteredProducts[prevIdx]!.slug);
  }

  function handleNextGarment() {
    if (filteredProducts.length === 0) return;
    const nextIdx =
      currentListIndex === -1 || currentListIndex >= filteredProducts.length - 1
        ? 0
        : currentListIndex + 1;
    selectProduct(filteredProducts[nextIdx]!.slug);
  }

  function handleTakePhoto() {
    setSnapshotError(null);
    const video = videoRef.current;
    const canvas = webglCanvasRef.current;
    if (!video || !canvas) {
      setSnapshotError("Camera and 3D overlay must be active to take a photo.");
      return;
    }

    try {
      const dataUrl = captureFittingSnapshot(video, canvas, true);
      setSnapshotUrl(dataUrl);
      triggerSnapshotDownload(
        dataUrl,
        `virtualfit-${selectedProduct.slug}.png`,
      );
    } catch (err) {
      setSnapshotError(
        err instanceof Error ? err.message : "Failed to capture snapshot.",
      );
    }
  }

  const activeColor =
    selectedProduct.colors[selectedColorIndex] ?? selectedProduct.colors[0];
  const primaryGarmentColor = activeColor?.hex ?? "#C8B8A2";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      {/* Page Title */}
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
            Interactive Studio
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-zinc-900 sm:text-3xl">
            Virtual Fitting Room
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowTelemetry((prev) => !prev)}
            aria-pressed={showTelemetry}
            className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-[11px] font-medium text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-900"
          >
            {showTelemetry ? "Hide Telemetry" : "Show Telemetry"}
          </button>
          <p className="text-xs text-zinc-500">
            Local browser pose detection &bull; Articulated 3D preview
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Central Camera / 3D / AI Preview Area */}
        <section
          aria-label="Camera preview and AR fitting canvas"
          className="lg:col-span-7"
        >
          {/* Unified Mode Switcher */}
          <div
            role="tablist"
            aria-label="Virtual try-on modes"
            className="mb-4 flex flex-wrap gap-2"
          >
            {(
              [
                { id: "live-ar", label: "Live Body AR" },
                { id: "in-space", label: "In Space (3D Preview)" },
                { id: "ai-photo", label: "AI Photo Try-On" },
              ] as const
            ).map((modeTab) => {
              const active = tryOnMode === modeTab.id;
              return (
                <button
                  key={modeTab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (modeTab.id !== "live-ar" && isCameraActive) {
                      stopCamera();
                    }
                    setTryOnMode(modeTab.id);
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-zinc-900 text-white"
                      : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900 hover:text-zinc-900"
                  }`}
                >
                  {modeTab.label}
                </button>
              );
            })}
          </div>

          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 sm:aspect-[4/5] lg:min-h-[560px]">
            {tryOnMode === "in-space" ? (
              <InSpaceGarmentViewer
                garmentColor={primaryGarmentColor}
                garmentStyle={calibration.garmentStyle}
                modelUrl={calibration.modelUrl}
              />
            ) : tryOnMode === "ai-photo" ? (
              <AiPhotoTryOnPanel
                productSlug={selectedProduct.slug}
                productName={selectedProduct.name}
              />
            ) : (
              <>
                {/* Live Video Layer (mirrored for natural fitting-room view) */}
            <video
              ref={videoRef}
              playsInline
              muted
              aria-label="Live camera preview"
              className={`h-full w-full -scale-x-100 object-cover transition-opacity duration-300 ${
                isCameraActive ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            />

            {/* Three.js / React Three Fiber Articulated Overlay */}
            {isCameraActive && (
              <ARGarmentScene
                transformRef={transformRef}
                telemetryRef={telemetryRef}
                canvasRef={webglCanvasRef}
                garmentColor={primaryGarmentColor}
                garmentStyle={calibration.garmentStyle}
                modelUrl={calibration.modelUrl}
              />
            )}

            {/* Idle State: Permission & Privacy Explanation */}
            {cameraStatus === "idle" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-50/95 p-6 text-center sm:p-10">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-900 shadow-2xs">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z"
                    />
                  </svg>
                </div>

                <h2 className="mt-5 text-lg font-medium text-zinc-900 sm:text-xl">
                  Try On {selectedProduct.name}
                </h2>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-600 sm:text-sm">
                  Camera access is used solely to detect your upper-body pose in
                  real time. All video frames are processed locally in your
                  browser—nothing is uploaded, recorded, or stored.
                </p>

                <button
                  type="button"
                  onClick={startCamera}
                  className="mt-6 rounded-full bg-[#18181B] px-8 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-zinc-800"
                >
                  Start Camera
                </button>

                <p className="mt-4 max-w-sm text-[11px] text-zinc-400">
                  Uses an articulated 3D garment preview driven by local pose
                  landmarks (not physical cloth simulation or tailoring measurements).
                </p>
              </div>
            )}

            {/* Requesting Camera State */}
            {cameraStatus === "requesting" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-50/95 p-6 text-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
                <p className="mt-4 text-sm font-medium text-zinc-900">
                  Initializing Camera...
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Please approve the browser camera prompt when asked.
                </p>
              </div>
            )}

            {/* Denied / Unavailable / Error States */}
            {(cameraStatus === "denied" ||
              cameraStatus === "unavailable" ||
              cameraStatus === "error") &&
              cameraError && (
                <div
                  role="alert"
                  className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-50/95 p-6 text-center sm:p-10"
                >
                  <p className="text-sm font-semibold text-zinc-900 sm:text-base">
                    {cameraError.title}
                  </p>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    {cameraError.message}
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="mt-6 rounded-full bg-[#18181B] px-7 py-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
                  >
                    Try Again
                  </button>
                </div>
              )}

            {/* Active Top Status Badges & Optional Telemetry HUD */}
            {isCameraActive && (
              <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-medium text-zinc-900 shadow-xs backdrop-blur-sm">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        trackingStatus === "tracking"
                          ? "bg-emerald-500"
                          : trackingStatus === "error"
                            ? "bg-red-500"
                            : "bg-amber-500"
                      }`}
                    />
                    {getTrackingLabel(trackingStatus)}
                  </span>

                  <span className="rounded-full bg-zinc-900/85 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm">
                    {calibration.modelUrl
                      ? "3D GLB Garment"
                      : "Articulated 3D Preview"}
                  </span>
                </div>

                {showTelemetry && (
                  <div
                    data-testid="ar-telemetry-hud"
                    className="self-start rounded-xl bg-zinc-950/80 px-3 py-2 font-mono text-[11px] text-zinc-100 backdrop-blur-sm"
                  >
                    Inference: {telemetryDisplay.inferenceMs.toFixed(1)}ms | FPS:{" "}
                    {telemetryDisplay.renderFps} | Conf:{" "}
                    {(telemetryDisplay.confidence * 100).toFixed(0)}% |{" "}
                    {telemetryDisplay.delegate ?? "..."} | Seg:{" "}
                    {telemetryDisplay.segmentationActive ? "On" : "Off"}
                  </div>
                )}
              </div>
            )}

            {/* Telemetry Preview Note when Camera is Idle */}
            {!isCameraActive && showTelemetry && (
              <div
                data-testid="ar-telemetry-hud"
                className="pointer-events-none absolute left-4 top-4 rounded-xl bg-zinc-950/80 px-3 py-2 font-mono text-[11px] text-zinc-100"
              >
                Telemetry ready &bull; Start camera to measure live FPS &amp; inference
              </div>
            )}

            {/* Tracking Model Error Banner */}
            {isCameraActive && trackingError && (
              <div
                role="alert"
                className="absolute inset-x-4 top-16 rounded-xl border border-red-200 bg-red-50/95 px-4 py-2.5 text-xs text-red-800"
              >
                Pose tracking error: {trackingError}
              </div>
            )}

            {/* Active Bottom Controls */}
            {isCameraActive && (
              <div className="absolute inset-x-4 bottom-4 flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white/95 p-3.5 shadow-sm backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Visual Size Presets */}
                  <div className="flex items-center gap-1.5" role="group" aria-label="Visual fit size presets">
                    <span className="mr-1 text-[11px] font-medium text-zinc-600">
                      Fit:
                    </span>
                    {SIZE_PRESETS.map((preset) => {
                      const active = Math.abs(garmentScale - preset.scale) < 0.02;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setGarmentScale(preset.scale)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                            active
                              ? "bg-zinc-900 text-white"
                              : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTakePhoto}
                      className="rounded-full border border-zinc-900 bg-white px-4 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-100"
                    >
                      Take Photo
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-700"
                    >
                      Stop Camera
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <label
                    htmlFor="garment-scale"
                    className="whitespace-nowrap text-[11px] font-medium text-zinc-700"
                  >
                    Scale ({garmentScale.toFixed(2)}x)
                  </label>
                  <input
                    id="garment-scale"
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={garmentScale}
                    onChange={(event) =>
                      setGarmentScale(Number(event.target.value))
                    }
                    className="w-full accent-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => setGarmentScale(1)}
                    className="text-[11px] font-medium text-zinc-600 underline underline-offset-2 hover:text-zinc-900"
                  >
                    Reset
                  </button>
                </div>

                {snapshotError && (
                  <p className="text-[11px] text-red-600">{snapshotError}</p>
                )}
              </div>
            )}
              </>
            )}
          </div>

          {/* Local Snapshot Preview Strip */}
          {snapshotUrl && (
            <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-3">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={snapshotUrl}
                  alt="Captured Virtual Try-On snapshot"
                  className="h-14 w-11 rounded-lg border border-zinc-200 object-cover"
                />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Snapshot Captured Locally
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Not uploaded or stored on any server.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSnapshotUrl(null)}
                className="text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900"
              >
                Dismiss
              </button>
            </div>
          )}
        </section>

        {/* Right Product Selection Panel */}
        <aside
          aria-label="Garment selection panel"
          className="flex flex-col gap-6 lg:col-span-5"
        >
          {/* Selected Product Card */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                Selected Garment
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevGarment}
                  aria-label="Previous garment"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-xs text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-900"
                >
                  &larr;
                </button>
                <button
                  type="button"
                  onClick={handleNextGarment}
                  aria-label="Next garment"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-xs text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-900"
                >
                  &rarr;
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                <Image
                  src={selectedProduct.images[0] ?? "/images/solene-blazer.jpg"}
                  alt={selectedProduct.name}
                  fill
                  sizes="80px"
                  className="object-cover object-top"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                  {selectedProduct.categoryLabel}
                </p>
                <h2 className="truncate text-base font-medium text-zinc-900">
                  {selectedProduct.name}
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-zinc-900">
                  {formatPrice(selectedProduct.price, selectedProduct.currency)}
                </p>

                {/* Live 3D Garment Color Swatches */}
                <div className="mt-2 flex items-center gap-2">
                  {selectedProduct.colors.map((color, idx) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColorIndex(idx)}
                      aria-label={`Preview ${color.name}`}
                      title={color.name}
                      className={`h-4 w-4 rounded-full border transition-transform ${
                        idx === selectedColorIndex
                          ? "scale-110 border-zinc-900 ring-2 ring-zinc-900 ring-offset-1"
                          : "border-zinc-300"
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                  ))}
                  <Link
                    href={`/products/${selectedProduct.slug}`}
                    className="ml-2 text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Category Tabs & Garment List */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
              Switch Garment
            </h3>

            <div
              role="tablist"
              aria-label="Try-on garment categories"
              className="mt-3 flex flex-wrap gap-2 border-b border-zinc-100 pb-3"
            >
              {CATEGORY_TABS.map((tab) => {
                const isSelected = activeCategory === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveCategory(tab.value)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? "bg-zinc-900 text-white"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {filteredProducts.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                No garments in this category.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                {filteredProducts.map((product) => {
                  const isSelected = product.slug === selectedProduct.slug;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => selectProduct(product.slug)}
                      aria-pressed={isSelected}
                      className={`flex items-center gap-3 rounded-xl border p-2 text-left transition-all ${
                        isSelected
                          ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900"
                          : "border-zinc-200 bg-white hover:border-zinc-400"
                      }`}
                    >
                      <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                        <Image
                          src={product.images[0] ?? "/images/solene-blazer.jpg"}
                          alt={product.name}
                          fill
                          sizes="44px"
                          className="object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-zinc-900">
                          {product.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {formatPrice(product.price, product.currency)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
