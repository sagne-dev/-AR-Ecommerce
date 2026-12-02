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
    <div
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
      </div>
    </div>
  );
}
