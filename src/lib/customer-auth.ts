import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { getIntegrationEnv } from "@/lib/env";
import { ApiError } from "@/server/errors/api-error";

export const CUSTOMER_SESSION_COOKIE = "virtualfit_customer_session";
const CUSTOMER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

export interface CustomerSession {
  customerId: string;
  email: string;
  name: string;
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(getIntegrationEnv().JWT_SECRET);
}

export async function createCustomerSessionToken(session: CustomerSession): Promise<string> {
  return new SignJWT({ email: session.email, name: session.name })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(session.customerId)
    .setIssuedAt()
    .setExpirationTime(`${CUSTOMER_SESSION_TTL_SECONDS}s`)
    .sign(secretKey());
}

export async function verifyCustomerSessionToken(token: string | undefined): Promise<CustomerSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const email = typeof payload.email === "string" ? payload.email : null;
    const name = typeof payload.name === "string" ? payload.name : null;
    const customerId = payload.sub;
    if (!email || !name || !customerId) return null;
    return { customerId, email, name };
  } catch {
    return null;
  }
}

export function getCustomerCookieOptions(maxAge = CUSTOMER_SESSION_TTL_SECONDS) {
  return {
    name: CUSTOMER_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  try {
    const store = await cookies();
    return verifyCustomerSessionToken(store.get(CUSTOMER_SESSION_COOKIE)?.value);
  } catch {
    return null;
  }
}

export async function requireCustomerSession(): Promise<CustomerSession> {
  const session = await getCustomerSession();
  if (!session) throw new ApiError("UNAUTHORIZED", "Customer authentication required.", 401);
  return session;
}

export function isCustomerJwtPayload(payload: JWTPayload): boolean {
  return typeof payload.sub === "string" && typeof payload.email === "string";
}
