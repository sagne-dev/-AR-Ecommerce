import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createCustomerSessionToken,
  getCustomerCookieOptions,
} from "@/lib/customer-auth";
import { getIntegrationEnv, getPublicEnv } from "@/lib/env";
import { getPrismaClient } from "@/lib/prisma";

const OAUTH_STATE_COOKIE = "virtualfit_google_oauth_state";
const OAUTH_NEXT_COOKIE = "virtualfit_google_oauth_next";

function sanitizeNextPath(raw: string | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/account";
  }
  return raw;
}

function redirectWithError(appUrl: string, errorCode: string, nextPath: string) {
  const url = new URL("/login", appUrl);
  url.searchParams.set("error", errorCode);
  if (nextPath !== "/account") url.searchParams.set("next", nextPath);
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const env = getIntegrationEnv();
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
  const nextPath = sanitizeNextPath(cookieStore.get(OAUTH_NEXT_COOKIE)?.value);

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  if (oauthError) {
    return redirectWithError(appUrl, "google_cancelled", nextPath);
  }

  if (
    !env.GOOGLE_CLIENT_ID ||
    !env.GOOGLE_CLIENT_SECRET ||
    !code ||
    !state ||
    !expectedState ||
    state !== expectedState
  ) {
    return redirectWithError(appUrl, "google_auth_failed", nextPath);
  }

  const redirectUri = `${appUrl}/api/auth/google/callback`;

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenPayload = (await tokenResponse.json().catch(() => null)) as {
      access_token?: string;
    } | null;

    if (!tokenResponse.ok || !tokenPayload?.access_token) {
      return redirectWithError(appUrl, "google_auth_failed", nextPath);
    }

    const userResponse = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
      },
    );

    const profile = (await userResponse.json().catch(() => null)) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    } | null;

    if (!userResponse.ok || !profile?.email || !profile.email_verified) {
      return redirectWithError(appUrl, "google_email_unverified", nextPath);
    }

    const email = profile.email.toLowerCase();
    const displayName = profile.name?.trim() || email.split("@")[0] || "Customer";

    const prisma = getPrismaClient();
    const customer = await prisma.customer.upsert({
      where: { email },
      update: { name: displayName },
      create: { email, name: displayName },
    });

    const sessionToken = await createCustomerSessionToken({
      customerId: customer.id,
      email: customer.email,
      name: customer.name,
    });

    const response = NextResponse.redirect(new URL(nextPath, appUrl));
    response.cookies.set({ ...getCustomerCookieOptions(), value: sessionToken });
    response.cookies.delete(OAUTH_STATE_COOKIE);
    response.cookies.delete(OAUTH_NEXT_COOKIE);
    return response;
  } catch {
    return redirectWithError(appUrl, "google_auth_failed", nextPath);
  }
}
