import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getIntegrationEnv, getPublicEnv } from "@/lib/env";

const OAUTH_STATE_COOKIE = "virtualfit_google_oauth_state";
const OAUTH_NEXT_COOKIE = "virtualfit_google_oauth_next";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/account";
  }
  return raw;
}

export async function GET(request: Request) {
  const env = getIntegrationEnv();
  const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const url = new URL(request.url);
  const nextPath = sanitizeNextPath(url.searchParams.get("next"));

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    const loginUrl = new URL("/login", appUrl);
    loginUrl.searchParams.set("error", "google_not_configured");
    if (nextPath !== "/account") loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  const state = randomBytes(24).toString("hex");
  const redirectUri = `${appUrl}/api/auth/google/callback`;

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("state", state);
  googleAuthUrl.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(googleAuthUrl);
  const cookieBase = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  };
  response.cookies.set({ ...cookieBase, name: OAUTH_STATE_COOKIE, value: state });
  response.cookies.set({ ...cookieBase, name: OAUTH_NEXT_COOKIE, value: nextPath });
  return response;
}
