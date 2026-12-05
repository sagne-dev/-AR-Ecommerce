"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/features/products/types";
import { ProductCard } from "@/components/products/ProductCard";

interface ProductRailProps {
  products: Product[];
  ariaLabel?: string;
}

export function ProductRail({
  products,
  ariaLabel = "Featured products",
}: ProductRailProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 1);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollButtons();

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || event.deltaY === 0) {
        return;
      }

      const maxScrollLeft = el.scrollWidth - el.clientWidth;
      if (maxScrollLeft <= 1) return;

      const scrollingRight = event.deltaY > 0;
      const canAdvance = scrollingRight
        ? el.scrollLeft < maxScrollLeft - 1
        : el.scrollLeft > 1;

      if (!canAdvance) return;

      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    el.addEventListener("scroll", updateScrollButtons, { passive: true });
    window.addEventListener("resize", updateScrollButtons);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollButtons)
        : null;
    resizeObserver?.observe(el);

    return () => {
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("scroll", updateScrollButtons);
      window.removeEventListener("resize", updateScrollButtons);
      resizeObserver?.disconnect();
    };
  }, [products.length, updateScrollButtons]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.8, 280);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 px-6 py-16 text-center">
        <p className="text-sm font-medium text-zinc-900">No items found</p>
        <p className="mt-1.5 max-w-sm text-xs text-zinc-500">
          Check back soon for new pieces.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          aria-label={`Scroll ${ariaLabel} left`}
          className="absolute left-2 top-[38%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-900 shadow-sm backdrop-blur-sm transition-colors hover:bg-zinc-900 hover:text-white sm:flex"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 19.5 8.25 12l7.5-7.5"
            />
          </svg>
        </button>
      )}

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          aria-label={`Scroll ${ariaLabel} right`}
          className="absolute right-2 top-[38%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-900 shadow-sm backdrop-blur-sm transition-colors hover:bg-zinc-900 hover:text-white sm:flex"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m8.25 4.5 7.5 7.5-7.5 7.5"
            />
          </svg>
        </button>
      )}

      <div
        ref={scrollRef}
        aria-label={ariaLabel}
        role="region"
        className="-mx-4 overflow-x-auto overscroll-x-contain px-4 pb-4 [scrollbar-color:#a1a1aa_transparent] [scrollbar-width:thin] sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10"
      >
        <div className="flex gap-5">
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[72vw] shrink-0 sm:w-[38vw] lg:w-[calc((100%-3.75rem)/4)]"
            >
              <ProductCard product={product} />
            </div>
          ))}
          <div aria-hidden="true" className="w-px shrink-0 sm:w-1 lg:w-5" />
        </div>
      </div>
    </div>
  );
}
