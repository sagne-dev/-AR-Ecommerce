"use client";

import { useVirtualTryOn } from "@/features/virtual-try-on/context/VirtualTryOnContext";
import type { TryOnProductTarget } from "@/features/virtual-try-on/types";

interface TryOnButtonProps {
  product: TryOnProductTarget;
  variant?: "card" | "pdp";
}

export function TryOnButton({ product, variant = "card" }: TryOnButtonProps) {
  const { requestTryOn, isGenerating, activeProduct } = useVirtualTryOn();
  const isThisGenerating = isGenerating && activeProduct?.slug === product.slug;

  function handleClick() {
    void requestTryOn(product);
  }

  if (variant === "pdp") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={isGenerating}
        className="flex w-full items-center justify-center rounded-full border border-zinc-900 bg-white px-6 py-3 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
      >
        {isThisGenerating ? "Creating Virtual Try-On..." : "Try On"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isGenerating}
      className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isThisGenerating ? "Trying..." : "Try On"}
    </button>
  );
}
