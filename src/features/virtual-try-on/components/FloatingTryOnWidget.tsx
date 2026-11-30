"use client";

import { useRef, useState } from "react";
import { WebcamCaptureModal } from "@/features/virtual-try-on/components/WebcamCaptureModal";
import { useVirtualTryOn } from "@/features/virtual-try-on/context/VirtualTryOnContext";
import {
  fileToCompressedDataUrl,
  validateCustomerImageFile,
} from "@/features/virtual-try-on/utils/image-processing";

export function FloatingTryOnWidget() {
  const {
    originalPhotoDataUrl,
    generatedResult,
    activeProduct,
    pendingProduct,
    isExpanded,
    isGenerating,
    error,
    storageWarning,
    expandWidget,
    minimizeWidget,
    setCustomerPhoto,
    retryTryOn,
    resetResult,
    clearSession,
  } = useVirtualTryOn();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewDraftUrl, setPreviewDraftUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showWebcam, setShowWebcam] = useState(false);
  const [changingPhoto, setChangingPhoto] = useState(false);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateCustomerImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setPreviewDraftUrl(dataUrl);
      setShowWebcam(false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not process image.",
      );
    }
  }

  function handleAcceptDraft() {
    if (!previewDraftUrl) return;
    const accepted = previewDraftUrl;
    setPreviewDraftUrl(null);
    setChangingPhoto(false);
    setCustomerPhoto(accepted);
  }

  function handleClearAll() {
    setPreviewDraftUrl(null);
    setUploadError(null);
    setShowWebcam(false);
    setChangingPhoto(false);
    clearSession();
  }

  const displayedImageUrl =
    generatedResult?.generatedImageDataUrl ?? originalPhotoDataUrl;

  if (!isExpanded) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          type="button"
          onClick={expandWidget}
          data-testid="floating-tryon-launcher"
          aria-label="Open Virtual Try-On widget"
          className="flex items-center gap-2.5 rounded-full border border-zinc-200 bg-[#18181B] px-4 py-2.5 text-xs font-medium text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-zinc-800"
        >
          {originalPhotoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={originalPhotoDataUrl}
              alt="Saved customer photo"
              className="h-6 w-6 rounded-full border border-white/40 object-cover"
            />
          ) : (
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          )}
          <span>Virtual Try-On</span>
        </button>
      </div>
    );
  }

  const showUploaderOptions =
    (!originalPhotoDataUrl || changingPhoto) && !previewDraftUrl && !showWebcam;

  return (
    <aside
      aria-label="Virtual Try-On widget"
      data-testid="floating-tryon-widget"
      className="fixed bottom-4 right-4 z-50 flex max-h-[80vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl sm:w-[320px]"
    >
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileSelect}
        aria-label="Upload customer photo"
        className="hidden"
      />

      {/* Widget Header */}
      <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-tight text-zinc-900">
            Virtual Try-On
          </p>
          {activeProduct && (
            <p className="truncate text-[11px] text-zinc-500">
              {activeProduct.name}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={minimizeWidget}
            aria-label="Minimize Virtual Try-On"
            className="rounded-full px-2.5 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            &minus;
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            aria-label="Clear photo and close Virtual Try-On"
            className="rounded-full px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            &times;
          </button>
        </div>
      </div>

      {/* Widget Body */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {storageWarning && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            {storageWarning}
          </p>
        )}

        {uploadError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {uploadError}
          </div>
        )}

        {/* Webcam Capture Flow */}
        {showWebcam && (
          <WebcamCaptureModal
            onCapture={(dataUrl) => {
              setShowWebcam(false);
              setPreviewDraftUrl(dataUrl);
            }}
            onCancel={() => setShowWebcam(false)}
          />
        )}

        {/* Preview Before Accepting Photo */}
        {previewDraftUrl && !showWebcam && (
          <div className="space-y-3">
            <div className="relative h-56 w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewDraftUrl}
                alt="Photo preview before saving"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAcceptDraft}
                className="flex-1 rounded-full bg-[#18181B] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Use This Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDraftUrl(null);
                  fileInputRef.current?.click();
                }}
                className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-900"
              >
                Replace
              </button>
            </div>
          </div>
        )}

        {/* Empty State / Change Photo Options */}
        {showUploaderOptions && (
          <div className="space-y-3 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/70 p-4 text-center">
            <p className="text-xs font-medium text-zinc-900">
              {pendingProduct
                ? `Add your photo to try on ${pendingProduct.name}`
                : changingPhoto
                  ? "Choose a new customer photo"
                  : "See yourself in any piece"}
            </p>
            <p className="text-[11px] leading-relaxed text-zinc-500">
              Upload or take a photo once for this session. When you click{" "}
              <span className="font-medium text-zinc-700">Try On</span>, your
              photo is sent to Google&apos;s Gemini API to generate a preview.
            </p>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 rounded-full bg-[#18181B] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Upload Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setShowWebcam(true);
                }}
                className="flex-1 rounded-full border border-zinc-900 bg-white px-4 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
              >
                Take Photo
              </button>
            </div>
            {changingPhoto && (
              <button
                type="button"
                onClick={() => setChangingPhoto(false)}
                className="text-[11px] font-medium text-zinc-500 underline underline-offset-4 hover:text-zinc-900"
              >
                Cancel
              </button>
            )}
          </div>
        )}

        {/* Active Customer Photo or Generated Try-On Result */}
        {originalPhotoDataUrl &&
          !changingPhoto &&
          !previewDraftUrl &&
          !showWebcam && (
            <div className="space-y-3">
              <div className="relative h-56 w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
                {displayedImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={displayedImageUrl}
                    alt={
                      generatedResult
                        ? `Virtual try-on preview wearing ${generatedResult.productName}`
                        : "Your original saved photo"
                    }
                    className="h-full w-full object-cover"
                  />
                )}

                {isGenerating && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/65 p-4 text-center text-white backdrop-blur-xs">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <p className="mt-3 text-xs font-medium">
                      Creating your virtual try-on...
                    </p>
                    {activeProduct && (
                      <p className="mt-1 text-[11px] text-zinc-300">
                        {activeProduct.name}
                      </p>
                    )}
                  </div>
                )}

                {generatedResult && !isGenerating && (
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-zinc-950/80 px-2.5 py-1 text-[10px] font-medium text-white">
                    {generatedResult.productName}
                  </span>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  <span>{error}</span>
                  {activeProduct && (
                    <button
                      type="button"
                      onClick={() => void retryTryOn()}
                      className="shrink-0 font-semibold underline underline-offset-2"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {generatedResult && (
                <p className="text-[10px] leading-relaxed text-zinc-400">
                  AI-generated preview for visual styling only; does not
                  guarantee exact size or measurements.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                {generatedResult ? (
                  <button
                    type="button"
                    onClick={resetResult}
                    className="rounded-full border border-zinc-200 px-3 py-1.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-900"
                  >
                    Reset
                  </button>
                ) : (
                  <span className="text-[11px] text-zinc-500">
                    Click &ldquo;Try On&rdquo; on any product
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChangingPhoto(true)}
                    className="rounded-full border border-zinc-200 px-3 py-1.5 text-[11px] font-medium text-zinc-700 hover:border-zinc-900"
                  >
                    Change Photo
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-zinc-500 hover:text-zinc-900"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          )}
      </div>
    </aside>
  );
}
