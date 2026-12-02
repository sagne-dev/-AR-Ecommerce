import { getIntegrationEnv, getPublicEnv } from "@/lib/env";
import { ApiError } from "@/server/errors/api-error";

interface ChapaInitializeResponse { status?: string; message?: string; data?: { checkout_url?: string; tx_ref?: string }; }

export async function initializeChapaPayment(input: { amount: string; email: string; firstName: string; phone?: string; txRef: string }): Promise<{ checkoutUrl: string; txRef: string }> {
  const env = getIntegrationEnv();
  if (!env.CHAPA_SECRET_KEY || !env.CHAPA_CALLBACK_URL) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Chapa payment is not configured. Set CHAPA_SECRET_KEY and CHAPA_CALLBACK_URL.", 503);
  }
  const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const returnUrl = `${appUrl}/checkout/success?tx_ref=${encodeURIComponent(input.txRef)}`;
  const response = await fetch("https://api.chapa.co/v1/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.CHAPA_SECRET_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: input.amount, currency: "ETB", email: input.email, first_name: input.firstName, phone_number: input.phone, tx_ref: input.txRef, callback_url: env.CHAPA_CALLBACK_URL, return_url: returnUrl }),
  });
  const payload = (await response.json().catch(() => null)) as ChapaInitializeResponse | null;
  if (!response.ok || payload?.status !== "success" || !payload.data?.checkout_url) {
    throw new ApiError("INTERNAL_SERVER_ERROR", payload?.message ?? "Chapa payment initialization failed.", 502);
  }
  return { checkoutUrl: payload.data.checkout_url, txRef: payload.data.tx_ref ?? input.txRef };
}

export async function verifyChapaPayment(txRef: string): Promise<boolean> {
  const key = getIntegrationEnv().CHAPA_SECRET_KEY;
  if (!key) throw new ApiError("INTERNAL_SERVER_ERROR", "Chapa payment is not configured.", 503);
  const response = await fetch(`https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15_000),
  });
  const payload = (await response.json().catch(() => null)) as {
    status?: string;
    data?: { status?: string; tx_ref?: string; currency?: string; amount?: string | number };
  } | null;
  return response.ok && payload?.status === "success" && payload.data?.status === "success" &&
    (payload.data.tx_ref === undefined || payload.data.tx_ref === txRef) &&
    (payload.data.currency === undefined || payload.data.currency === "ETB");
}
