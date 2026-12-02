"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/features/cart/context/CartContext";

interface CheckoutSuccessClientProps {
  txRef: string | null;
}

type VerificationState =
  | { status: "verifying" }
  | { status: "confirmed"; orderId: string; txRef: string }
  | { status: "failed"; message: string };

export function CheckoutSuccessClient({ txRef }: CheckoutSuccessClientProps) {
  const { clearCart } = useCart();
  const [state, setState] = useState<VerificationState>(() =>
    txRef
      ? { status: "verifying" }
      : { status: "failed", message: "Missing payment transaction reference." },
  );

  useEffect(() => {
    if (!txRef) return;
    let cancelled = false;

    async function verify() {
      try {
        const response = await fetch(
          `/api/payments/chapa/callback?tx_ref=${encodeURIComponent(txRef!)}`,
          { cache: "no-store" },
        );
        const payload = (await response.json().catch(() => null)) as {
          data?: { paid?: boolean; orderId?: string; txRef?: string };
          error?: { message?: string };
        } | null;

        if (cancelled) return;

        if (response.ok && payload?.data?.paid && payload.data.orderId) {
          clearCart();
          setState({
            status: "confirmed",
            orderId: payload.data.orderId,
            txRef: payload.data.txRef ?? txRef!,
          });
        } else {
          setState({
            status: "failed",
            message:
              payload?.error?.message ??
              "Payment could not be confirmed. If you were charged, please contact support.",
          });
        }
      } catch {
        if (!cancelled) {
          setState({
            status: "failed",
            message: "Unable to verify payment right now. Please check your account orders.",
          });
        }
      }
    }

    void verify();
    return () => {
      cancelled = true;
    };
  }, [txRef, clearCart]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:py-20">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        {state.status === "verifying" ? (
          <>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
              Verifying Payment
            </p>
            <h1 className="mt-2 text-2xl font-medium text-zinc-900">
              Confirming your Chapa transaction...
            </h1>
            <p className="mt-3 text-sm text-zinc-600">
              Please wait a moment while we confirm your order.
            </p>
          </>
        ) : state.status === "confirmed" ? (
          <>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-700">
              Payment Confirmed
            </p>
            <h1 className="mt-2 text-2xl font-medium text-zinc-900">
              Thank you for your order
            </h1>
            <p className="mt-3 text-sm text-zinc-600">
              Order ID:{" "}
              <span className="font-mono font-medium text-zinc-900">
                {state.orderId}
              </span>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Reference: {state.txRef}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/account"
                className="rounded-full bg-[#18181B] px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-zinc-800"
              >
                View Orders
              </Link>
              <Link
                href="/products"
                className="rounded-full border border-zinc-300 px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-zinc-800 hover:bg-zinc-50"
              >
                Continue Shopping
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-red-700">
              Payment Not Confirmed
            </p>
            <h1 className="mt-2 text-2xl font-medium text-zinc-900">
              We could not confirm your payment
            </h1>
            <p className="mt-3 text-sm text-zinc-600">{state.message}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/checkout"
                className="rounded-full bg-[#18181B] px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-zinc-800"
              >
                Return to Checkout
              </Link>
              <Link
                href="/cart"
                className="rounded-full border border-zinc-300 px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-zinc-800 hover:bg-zinc-50"
              >
                View Bag
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
