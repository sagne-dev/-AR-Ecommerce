"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/features/cart/context/CartContext";
import {
  checkoutFormSchema,
  type CheckoutFormValues,
} from "@/features/checkout/validators/checkout-form";
import {
  ApiClientError,
  submitMockCheckoutApi,
  type ApiCheckoutResponse,
} from "@/lib/api-client";
import { formatPrice } from "@/lib/format";

type FieldErrors = Partial<Record<keyof CheckoutFormValues, string>>;

export function CheckoutPageClient() {
  const { items, itemCount, subtotal, isHydrated, syncMode, clearCart } =
    useCart();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [customerNote, setCustomerNote] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<
    ApiCheckoutResponse["data"] | null
  >(null);
  const [offlinePreviewNotice, setOfflinePreviewNotice] = useState<
    string | null
  >(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setOfflinePreviewNotice(null);

    const parsed = checkoutFormSchema.safeParse({
      fullName,
      email,
      shippingAddress,
      city,
      postalCode,
      customerNote: customerNote || undefined,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CheckoutFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});

    if (syncMode === "local" || items.every((item) => !item.serverCartItemId)) {
      setOfflinePreviewNotice(
        "PostgreSQL is not connected in this environment. Your mock checkout form was validated, and no real payment or database order was processed.",
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await submitMockCheckoutApi({
        customerNote: parsed.data.customerNote,
        customerName: parsed.data.fullName,
        customerEmail: parsed.data.email,
        customerCity: parsed.data.city,
      });
      setOrderResult(response.data);
      clearCart();
    } catch (error) {
      if (error instanceof ApiClientError && error.isUnavailable) {
        setOfflinePreviewNotice(
          "PostgreSQL is not connected in this environment. Your mock checkout form was validated, and no real payment or database order was processed.",
        );
      } else if (error instanceof ApiClientError) {
        setSubmitError(error.message);
      } else {
        setSubmitError("Unable to reach checkout service. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mb-8 flex flex-col justify-between gap-2 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
            Mock Checkout
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-zinc-900 sm:text-3xl">
            Order Review &amp; Checkout
          </h1>
        </div>
        <Link
          href="/cart"
          className="text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900"
        >
          Back to Bag
        </Link>
      </div>

      {/* Explicit Mock Payment Notice */}
      <div
        role="note"
        className="mb-8 rounded-2xl border border-zinc-200 bg-zinc-50 px-5 py-4 text-xs leading-relaxed text-zinc-700 sm:text-sm"
      >
        <span className="font-semibold text-zinc-900">Mock Checkout Notice:</span>{" "}
        This is a simulated checkout flow. No real payment is processed and no
        payment card information is collected.
      </div>

      {!isHydrated ? (
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />
      ) : orderResult ? (
        <section
          aria-label="Mock order confirmation"
          className="rounded-2xl border border-zinc-200 bg-white p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            {orderResult.mode} &bull; Payment Processed:{" "}
            {String(orderResult.paymentProcessed)}
          </p>
          <h2 className="mt-2 text-2xl font-medium text-zinc-900">
            Mock Order Recorded
          </h2>
          <p className="mt-2 text-sm text-zinc-600">{orderResult.message}</p>
          <p className="mt-4 text-xs text-zinc-500">
            Order ID: <span className="font-mono text-zinc-900">{orderResult.order.id}</span>{" "}
            &bull; Total:{" "}
            <span className="font-semibold text-zinc-900">
              {formatPrice(Number(orderResult.order.total), "ETB")}
            </span>
          </p>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-full bg-[#18181B] px-7 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-zinc-800"
          >
            Continue Shopping
          </Link>
        </section>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 px-6 py-16 text-center">
          <p className="text-base font-medium text-zinc-900">
            Your shopping bag is empty
          </p>
          <p className="mt-2 max-w-sm text-xs text-zinc-500 sm:text-sm">
            Add garments to your bag before proceeding to mock checkout.
          </p>
          <Link
            href="/products"
            className="mt-6 rounded-full bg-[#18181B] px-7 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-zinc-800"
          >
            Browse Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Shipping Details Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-7"
          >
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-900">
              Shipping Information
            </h2>

            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
              >
                {submitError}
              </div>
            )}

            {offlinePreviewNotice && (
              <div
                role="status"
                className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900"
              >
                {offlinePreviewNotice}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="shippingAddress"
                className="block text-xs font-medium text-zinc-700"
              >
                Street Address
              </label>
              <input
                id="shippingAddress"
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
              {fieldErrors.shippingAddress && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.shippingAddress}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="city"
                  className="block text-xs font-medium text-zinc-700"
                >
                  City
                </label>
                <input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                {fieldErrors.city && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.city}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="postalCode"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Postal Code
                </label>
                <input
                  id="postalCode"
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                {fieldErrors.postalCode && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.postalCode}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="customerNote"
                className="block text-xs font-medium text-zinc-700"
              >
                Delivery Note (Optional)
              </label>
              <textarea
                id="customerNote"
                rows={2}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#111111] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400 sm:text-sm"
            >
              {submitting ? "Submitting Mock Order..." : "Place Mock Order"}
            </button>
          </form>

          {/* Order Summary Sidebar */}
          <aside
            aria-label="Checkout order summary"
            className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 lg:col-span-5"
          >
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-900">
              Bag Summary ({itemCount})
            </h2>

            <ul className="mt-4 divide-y divide-zinc-200">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        fill
                        sizes="44px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-zinc-900">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {item.size} &bull; {item.color} &times; {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-zinc-900">
                    {formatPrice(
                      (Math.round(item.unitPrice * 100) * item.quantity) / 100,
                      item.currency,
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-4">
              <span className="text-sm font-semibold text-zinc-900">Total</span>
              <span className="text-base font-semibold text-zinc-900">
                {formatPrice(subtotal, "ETB")}
              </span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
