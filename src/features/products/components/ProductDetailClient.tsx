"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/features/cart/context/CartContext";
import { useFavorites } from "@/features/favorites/context/FavoritesContext";
import type { Product } from "@/features/products/types";
import { TryOnButton } from "@/features/virtual-try-on/components/TryOnButton";
import { fetchProductBySlugApi } from "@/lib/api-client";
import { formatPrice } from "@/lib/format";

interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const [liveProduct, setLiveProduct] = useState<Product>(product);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] ?? "S");
  const [selectedColor, setSelectedColor] = useState(
    product.colors[0]?.name ?? "Default",
  );
  const [addedToCart, setAddedToCart] = useState(false);
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const wishlisted = isFavorite(liveProduct.id);
  const [openSection, setOpenSection] = useState<
    "offers" | "details" | "delivery" | null
  >("details");

  useEffect(() => {
    const controller = new AbortController();
    void fetchProductBySlugApi(product.slug, controller.signal)
      .then((res) => {
        setLiveProduct((prev) => ({
          ...prev,
          id: res.data.id,
          price: Number(res.data.price),
          variants:
            res.data.variants.length > 0
              ? res.data.variants.map((v) => ({
                  id: v.id,
                  size: v.size ?? "One Size",
                  color: v.color ?? "Default",
                  sku: v.sku,
                  stockQuantity: v.stockQuantity,
                }))
              : prev.variants,
        }));
      })
      .catch(() => {
        // Keep SSR mock product when database is unavailable
      });

    return () => controller.abort();
  }, [product.slug]);

  const activeVariant = liveProduct.variants.find(
    (variant) =>
      variant.size === selectedSize && variant.color === selectedColor,
  );
  const isSelectedSizeAvailable = (size: string) =>
    liveProduct.variants.some(
      (variant) =>
        variant.size === size &&
        variant.color === selectedColor &&
        variant.stockQuantity > 0,
    );

  const mainImage =
    liveProduct.images[selectedImageIndex] ??
    liveProduct.images[0] ??
    "/images/solene-blazer.jpg";

  function handleAddToCart() {
    if (!activeVariant || activeVariant.stockQuantity <= 0) return;
    addItem({
      productId: liveProduct.id,
      productSlug: liveProduct.slug,
      productName: liveProduct.name,
      variantId: activeVariant.id,
      sku: activeVariant.sku,
      size: activeVariant.size,
      color: activeVariant.color,
      unitPrice: liveProduct.price,
      currency: liveProduct.currency,
      imageUrl: liveProduct.images[0] ?? "/images/solene-blazer.jpg",
      quantity: 1,
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2200);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-zinc-500">
        <Link href="/products" className="hover:text-zinc-900">
          Shop
        </Link>
        <span>/</span>
        <Link
          href={`/products?category=${product.category}`}
          className="hover:text-zinc-900"
        >
          {product.categoryLabel}
        </Link>
        <span>/</span>
        <span className="font-medium text-zinc-900">{product.name}</span>
      </nav>

      {/* Main 2-Column PDP Layout (matching product_detail.png) */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Image Gallery */}
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-zinc-100">
            {/* Imported catalog images may be hosted by the product source. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mainImage}
              alt={`${product.name} — view ${selectedImageIndex + 1}`}
              className="h-full w-full object-cover object-top"
            />
          </div>

          {product.images.length > 1 && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {product.images.map((imgSrc, index) => {
                const isActive = index === selectedImageIndex;
                return (
                  <button
                    key={`${imgSrc}-${index}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(index)}
                    aria-label={`View image ${index + 1} of ${product.name}`}
                    className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-100 transition-all ${
                      isActive
                        ? "ring-2 ring-zinc-900 ring-offset-2"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={`${product.name} thumbnail ${index + 1}`}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Product Configuration & Info Cards */}
        <div className="lg:col-span-6">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-2 flex items-center gap-3">
            <p className="text-lg font-semibold text-zinc-900">
              {formatPrice(product.price, product.currency)}
            </p>
            {product.compareAtPrice !== undefined && (
              <p className="text-sm text-zinc-400 line-through">
                {formatPrice(product.compareAtPrice, product.currency)}
              </p>
            )}
          </div>

          <p className="mt-2 text-xs text-zinc-500">
            Order within <span className="font-semibold text-zinc-900">06:20:42</span>{" "}
            to get next day delivery
          </p>

          {/* Variant Selectors */}
          <div className="mt-6">
            <p className="text-xs font-medium text-zinc-900">
              Select Size and Colour
            </p>

            {/* Size Pills */}
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Select size">
              {product.sizes.map((size) => {
                const available = isSelectedSizeAvailable(size);
                const selected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!available}
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[2.75rem] rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : available
                          ? "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-900"
                          : "cursor-not-allowed border-zinc-200 bg-zinc-50 text-zinc-300"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {/* Color Swatches */}
            <div className="mt-4 flex flex-wrap gap-3" role="radiogroup" aria-label="Select colour">
              {product.colors.map((color) => {
                const selected = selectedColor === color.name;
                return (
                  <button
                    key={color.name}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedColor(color.name)}
                    className="flex flex-col items-center gap-1"
                  >
                    <span
                      className={`h-6 w-10 rounded-full border transition-all ${
                        selected
                          ? "border-zinc-900 ring-2 ring-zinc-900 ring-offset-2"
                          : "border-zinc-300 hover:border-zinc-500"
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                    <span
                      className={`text-[11px] ${
                        selected ? "font-medium text-zinc-900" : "text-zinc-500"
                      }`}
                    >
                      {color.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Action Row */}
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!activeVariant || activeVariant.stockQuantity <= 0}
              className="flex-1 rounded-full bg-[#111111] px-6 py-3.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300 sm:text-sm"
            >
              {addedToCart
                ? `Added (${selectedSize} · ${selectedColor})`
                : activeVariant && activeVariant.stockQuantity > 0
                  ? "Add to Cart"
                  : "Out of Stock"}
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={wishlisted}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-zinc-200 text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-900"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill={wishlisted ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                />
              </svg>
            </button>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {liveProduct.tryOnSupported ? (
              <div className="flex-1">
                <TryOnButton
                  product={{
                    slug: liveProduct.slug,
                    name: liveProduct.name,
                    imageUrl: liveProduct.images[0] ?? "/images/solene-blazer.jpg",
                    categoryLabel: liveProduct.categoryLabel,
                  }}
                  variant="pdp"
                />
              </div>
            ) : (
              <div className="flex flex-1 items-center rounded-full border border-zinc-200 bg-zinc-50 px-5 py-3 text-xs text-zinc-500">
                Virtual Try-On is available for wearable Clothing items only.
              </div>
            )}
            {addedToCart && (
              <Link
                href="/cart"
                className="flex items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 px-6 py-3 text-xs font-medium text-zinc-900 transition-colors hover:border-zinc-900 sm:text-sm"
              >
                View Bag
              </Link>
            )}
          </div>

          {/* Accordion Cards (matching product_detail.png) */}
          <div className="mt-6 space-y-3">
            {/* Offers Available */}
            <div className="rounded-2xl border border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() =>
                  setOpenSection((prev) => (prev === "offers" ? null : "offers"))
                }
                aria-expanded={openSection === "offers"}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-medium text-zinc-900 sm:text-sm"
              >
                <span>Offers Available</span>
                <span className="text-zinc-500">
                  {openSection === "offers" ? "−" : "+"}
                </span>
              </button>
              {openSection === "offers" && (
                <div className="border-t border-zinc-100 px-5 py-3.5 text-xs text-zinc-600">
                  Complimentary express delivery across Addis Ababa on orders over ETB 5,000.00.
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="rounded-2xl border border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() =>
                  setOpenSection((prev) => (prev === "details" ? null : "details"))
                }
                aria-expanded={openSection === "details"}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-medium text-zinc-900 sm:text-sm"
              >
                <span>Product Details</span>
                <span className="text-zinc-500">
                  {openSection === "details" ? "−" : "+"}
                </span>
              </button>
              {openSection === "details" && (
                <div className="space-y-4 border-t border-zinc-100 px-5 py-4 text-xs leading-relaxed text-zinc-600">
                  <p>{liveProduct.description}</p>
                  {liveProduct.specifications &&
                  Object.keys(liveProduct.specifications).length > 0 ? (
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {Object.entries(liveProduct.specifications).map(
                        ([key, value]) => (
                          <div key={key}>
                            <dt className="font-medium text-zinc-900">{key}:</dt>
                            <dd className="mt-0.5">{value}</dd>
                          </div>
                        ),
                      )}
                    </dl>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <p className="font-medium text-zinc-900">Fit:</p>
                          <p className="mt-0.5">{liveProduct.fit}</p>
                        </div>
                        <div>
                          <p className="font-medium text-zinc-900">Fabric:</p>
                          <p className="mt-0.5">{liveProduct.fabric}</p>
                        </div>
                      </div>
                      <div>
                        <p className="font-medium text-zinc-900">Care:</p>
                        <p className="mt-0.5">{liveProduct.care}</p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Delivery & Return Details */}
            <div className="rounded-2xl border border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() =>
                  setOpenSection((prev) =>
                    prev === "delivery" ? null : "delivery",
                  )
                }
                aria-expanded={openSection === "delivery"}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-medium text-zinc-900 sm:text-sm"
              >
                <span>Delivery &amp; Return Details</span>
                <span className="text-zinc-500">
                  {openSection === "delivery" ? "−" : "+"}
                </span>
              </button>
              {openSection === "delivery" && (
                <ul className="space-y-2 border-t border-zinc-100 px-5 py-4 text-xs text-zinc-600">
                  <li>Deliver to: Standard &amp; Express Home Delivery</li>
                  <li>Return: 7-Day Return and Exchange</li>
                  <li>Cash on Delivery available</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
