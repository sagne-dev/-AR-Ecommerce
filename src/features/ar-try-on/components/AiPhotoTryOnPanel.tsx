"use client";

import { useState } from "react";
import type { TryOnAiResponseData } from "@/server/services/try-on-ai.service";

interface AiPhotoTryOnPanelProps {
  productSlug: string;
  productName: string;
}

export function AiPhotoTryOnPanel({
  productSlug,
  productName,
}: AiPhotoTryOnPanelProps) {
  const [userPhotoDataUrl, setUserPhotoDataUrl] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<TryOnAiResponseData | null>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setErrorMessage(null);
    setResult(null);
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrorMessage("Please choose a PNG, JPEG, or WebP photo.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setErrorMessage("Photo must be under 4MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUserPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleGenerate() {
    setErrorMessage(null);
    setResult(null);

    if (!userPhotoDataUrl) {
      setErrorMessage("Please upload a photo first.");
      return;
    }
    if (!consentAccepted) {
      setErrorMessage(
        "Please confirm consent before submitting your photo for AI processing.",
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/try-on/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug,
          userImageDataUrl: userPhotoDataUrl,
          consentAccepted: true,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        data?: TryOnAiResponseData;
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload?.data) {
        setErrorMessage(
          payload?.error?.message ?? "Unable to process AI photo try-on.",
        );
        return;
      }

      setResult(payload.data);
    } catch {
      setErrorMessage("Network error while contacting AI try-on service.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col justify-between bg-zinc-50 p-6 sm:p-8">
      <div className="space-y-5">
        <div>
          <span className="rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-medium text-white">
            AI Photo Try-On
          </span>
          <h2 className="mt-3 text-lg font-medium text-zinc-900">
            Generate AI Preview for {productName}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
            Upload a front-facing photo. Unlike Live Body AR, AI photo try-on
            requires explicit consent and sends only the selected photo to
            <code className="mx-1 rounded bg-zinc-200/70 px-1 py-0.5 text-[11px]">
              /api/try-on/ai
            </code>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Upload Input & Source Preview */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <label
              htmlFor="ai-photo-upload"
              className="block text-xs font-medium text-zinc-900"
            >
              1. Upload Your Photo
            </label>
            <input
              id="ai-photo-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="mt-2 block w-full text-xs text-zinc-600 file:mr-3 file:rounded-full file:border-0 file:bg-zinc-900 file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-zinc-800"
            />
            {userPhotoDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={userPhotoDataUrl}
                alt="Uploaded source photo"
                className="mt-3 aspect-[3/4] w-full rounded-xl border border-zinc-200 object-cover"
              />
            )}
          </div>

          {/* Result / Fallback Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4">
            <p className="text-xs font-medium text-zinc-900">
              2. AI Synthesis Result
            </p>
            {result?.resultImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={result.resultImageUrl}
                alt={`AI virtual try-on result for ${productName}`}
                className="mt-3 aspect-[3/4] w-full rounded-xl border border-zinc-200 object-cover"
              />
            ) : result ? (
              <div
                role="status"
                className="my-auto rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
              >
                <p className="font-semibold">
                  {result.mode} (Provider Not Configured)
                </p>
                <p className="mt-1">{result.message}</p>
              </div>
            ) : (
              <div className="my-auto py-10 text-center text-xs text-zinc-400">
                Upload a photo and confirm consent to generate a preview.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-3 border-t border-zinc-200 pt-4">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800"
          >
            {errorMessage}
          </div>
        )}

        <label className="flex items-start gap-2.5 text-xs text-zinc-700">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-zinc-900"
          />
          <span>
            I consent to sending this single photo for AI virtual try-on
            generation.
          </span>
        </label>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="w-full rounded-full bg-[#18181B] px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
        >
          {loading ? "Generating AI Preview..." : "Generate AI Try-On"}
        </button>
      </div>
    </div>
  );
}
