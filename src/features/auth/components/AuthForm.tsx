"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";

type AuthMode = "login" | "register";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Google Sign-In is not configured yet. Please sign in with email and password.",
  google_cancelled: "Google Sign-In was cancelled.",
  google_email_unverified:
    "Your Google account email is not verified. Please use a verified email.",
  google_auth_failed: "Google Sign-In failed. Please try again or use email.",
};

export function AuthForm({ mode }: { mode: AuthMode }) {
  const params = useSearchParams();
  const rawNext = params.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : null;
  const oauthErrorCode = params.get("error");
  const oauthError = oauthErrorCode
    ? OAUTH_ERROR_MESSAGES[oauthErrorCode] ?? "Unable to sign in with Google."
    : null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mode === "register" ? { name } : {}),
          email,
          password,
        }),
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok)
        throw new Error(payload.error?.message ?? "Unable to continue.");
      window.location.assign(safeNext ?? "/account");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to continue.");
    } finally {
      setSubmitting(false);
    }
  }

  const googleHref = safeNext
    ? `/api/auth/google?next=${encodeURIComponent(safeNext)}`
    : "/api/auth/google";
  const alternateHref = safeNext
    ? `${mode === "login" ? "/register" : "/login"}?next=${encodeURIComponent(safeNext)}`
    : mode === "login"
      ? "/register"
      : "/login";
  const displayedError = error ?? oauthError;

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <p className="text-center text-[11px] uppercase tracking-[0.16em] text-zinc-500">
        VirtualFit account
      </p>
      <h1 className="mt-2 text-center font-[family-name:var(--font-serif)] text-4xl">
        {mode === "login" ? "Welcome back" : "Create an account"}
      </h1>
      <p className="mt-3 text-center text-sm text-zinc-500">
        {safeNext === "/checkout"
          ? "Sign in with Google or email to place your order."
          : "Access your orders and keep your details together."}
      </p>

      <div className="mt-8 space-y-5 rounded-2xl border border-zinc-200 bg-white p-6">
        <a
          href={googleHref}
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

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-zinc-200" />
          <span className="mx-3 shrink-0 text-[11px] uppercase tracking-wider text-zinc-400">
            or with email
          </span>
          <div className="flex-grow border-t border-zinc-200" />
        </div>

        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="name" className="text-xs font-medium">
                Full name
              </label>
              <input
                id="name"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                className="mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-zinc-900"
              />
            </div>
          )}
          <div>
            <label htmlFor="email" className="text-xs font-medium">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              className="mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-zinc-900"
            />
          </div>
          <div>
            <label htmlFor="password" className="text-xs font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              className="mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-zinc-900"
            />
            {mode === "register" && (
              <p className="mt-1 text-xs text-zinc-500">
                Use at least 8 characters.
              </p>
            )}
          </div>
          {displayedError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {displayedError}
            </p>
          )}
          <button
            disabled={submitting}
            className="w-full rounded-full bg-zinc-900 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {submitting
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
          <p className="text-center text-sm text-zinc-500">
            {mode === "login"
              ? "New to VirtualFit?"
              : "Already have an account?"}{" "}
            <Link
              href={alternateHref}
              className="font-medium text-zinc-900 underline underline-offset-4"
            >
              {mode === "login" ? "Register" : "Sign in"}
            </Link>
          </p>
        </form>
      </div>
    </section>
  );
}
