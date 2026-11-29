import { cookies } from "next/headers";

export const CART_SESSION_COOKIE = "virtualfit_cart_session";

export async function getCartSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(CART_SESSION_COOKIE)?.value ?? null;
}

export async function getOrCreateCartSessionId(): Promise<{
  sessionId: string;
  isNew: boolean;
}> {
  const existing = await getCartSessionId();
  if (existing) {
    return { sessionId: existing, isNew: false };
  }

  return { sessionId: crypto.randomUUID(), isNew: true };
}
