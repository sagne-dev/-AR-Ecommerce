import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getAdminEnv } from "@/lib/env";
import { ApiError } from "@/server/errors/api-error";

export const ADMIN_SESSION_COOKIE_NAME = "virtualfit_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface AdminSession {
  email: string;
  exp: number;
}

function sha256Buffer(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const hashA = sha256Buffer(a);
  const hashB = sha256Buffer(b);
  return timingSafeEqual(hashA, hashB);
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

export function verifyAdminCredentials(
  email: string,
  password: string,
  envOverride?: { ADMIN_EMAIL: string; ADMIN_PASSWORD: string },
): boolean {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = envOverride ?? getAdminEnv();
  const normalizedInputEmail = email.trim().toLowerCase();
  const normalizedExpectedEmail = ADMIN_EMAIL.trim().toLowerCase();

  const emailMatches = constantTimeStringEqual(
    normalizedInputEmail,
    normalizedExpectedEmail,
  );
  const passwordMatches = constantTimeStringEqual(password, ADMIN_PASSWORD);

  return emailMatches && passwordMatches;
}

export function createAdminSessionToken(
  email: string,
  secretOverride?: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string {
  const secret = secretOverride ?? getAdminEnv().ADMIN_SESSION_SECRET;
  const payload: AdminSession = {
    email: email.trim().toLowerCase(),
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSessionToken(
  token: string | undefined | null,
  secretOverride?: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): AdminSession | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSignature] = parts;
  if (!encodedPayload || !providedSignature) return null;

  let secret: string;
  try {
    secret = secretOverride ?? getAdminEnv().ADMIN_SESSION_SECRET;
  } catch {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload, secret);
  if (!constantTimeStringEqual(providedSignature, expectedSignature)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as Partial<AdminSession>;

    if (
      typeof decoded.email !== "string" ||
      typeof decoded.exp !== "number" ||
      decoded.exp <= nowSeconds
    ) {
      return null;
    }

    return {
      email: decoded.email,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

export function getAdminCookieOptions(maxAge: number = SESSION_TTL_SECONDS) {
  return {
    name: ADMIN_SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new ApiError("UNAUTHORIZED", "Admin authentication required.", 401);
  }
  return session;
}
