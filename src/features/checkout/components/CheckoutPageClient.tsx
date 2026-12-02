"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/features/cart/context/CartContext";
import {
  checkoutFormSchema,
  type CheckoutFormValues,
} from "@/features/checkout/validators/checkout-form";
import {
  ApiClientError,
  submitChapaCheckoutApi,
} from "@/lib/api-client";
import { formatPrice } from "@/lib/format";

type FieldErrors = Partial<Record<keyof CheckoutFormValues, string>>;
type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export function CheckoutPageClient() {
  const { items, itemCount, subtotal, isHydrated, syncMode } = useCart();

  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const payload = (await res.json().catch(() => null)) as {
          data?: {
            authenticated?: boolean;
            customer?: { name?: string; email?: string } | null;
          };
        } | null;

        if (cancelled) return;

        if (res.ok && payload?.data?.authenticated && payload.data.customer) {
          setAuthStatus("authenticated");
          setFullName((prev) => prev || payload.data?.customer?.name || "");
          setEmail((prev) => prev || payload.data?.customer?.email || "");
        } else {
          setAuthStatus("unauthenticated");
        }
      } catch {
        if (!cancelled) setAuthStatus("unauthenticated");
      }
    }

    void loadSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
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
      const response = await submitChapaCheckoutApi({
        customerNote: parsed.data.customerNote,
        customerName: parsed.data.fullName,
        customerEmail: parsed.data.email,
        customerPhone: phone,
      });
      window.location.assign(response.data.checkoutUrl);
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
            Secure Checkout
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

      {/* Chapa payment notice */}
      <div role="note" className="mb-8 rounded-2xl border border-zinc-200 bg-zinc-50 px-5 py-4 text-xs leading-relaxed text-zinc-700 sm:text-sm">
        <span className="font-semibold text-zinc-900">Payment:</span>{" "}
        You will be redirected to Chapa to complete your payment securely. This store does not collect card details.
      </div>

      {!isHydrated || authStatus === "loading" ? (
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />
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
          {authStatus === "unauthenticated" ? (
            <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-7">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                Account Required
              </p>
              <h2 className="text-xl font-medium text-zinc-900">
                Sign in to place your order
              </h2>
              <p className="text-sm leading-relaxed text-zinc-600">
                Your bag items are saved. Sign in with Google or your email to
                continue to payment and track your order.
              </p>

              <div className="space-y-3 pt-2">
                <a
                  href="/api/auth/google?next=%2Fcheckout"
                  className="flex w-full items-center justify-center gap-3 rounded-full border border-zinc-300 bg-white px-5 py-3 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-50"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </a>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Link
                    href="/login?next=%2Fcheckout"
                    className="flex items-center justify-center rounded-full bg-[#111111] px-5 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-zinc-800"
                  >
                    Sign in with Email
                  </Link>
                  <Link
                    href="/register?next=%2Fcheckout"
                    className="flex items-center justify-center rounded-full border border-zinc-300 px-5 py-3 text-xs font-medium uppercase tracking-[0.14em] text-zinc-900 transition-colors hover:bg-zinc-50"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            </div>
          ) : (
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
              <label htmlFor="phone" className="block text-xs font-medium text-zinc-700">Phone (optional)</label>
              <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none" />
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
              {submitting ? "Redirecting to Chapa..." : "Continue to Payment"}
            </button>
          </form>
          )}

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
