"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";

type AuthMode = "login" | "register";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const params = useSearchParams();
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
        body: JSON.stringify({ ...(mode === "register" ? { name } : {}), email, password }),
      });
      const payload = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? "Unable to continue.");
      const next = params.get("next");
      window.location.assign(next?.startsWith("/") && !next.startsWith("//") ? next : "/account");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to continue.");
    } finally {
      setSubmitting(false);
    }
  }

  return <section className="mx-auto max-w-md px-4 py-16 sm:px-6"><p className="text-center text-[11px] uppercase tracking-[0.16em] text-zinc-500">VirtualFit account</p><h1 className="mt-2 text-center font-[family-name:var(--font-serif)] text-4xl">{mode === "login" ? "Welcome back" : "Create an account"}</h1><p className="mt-3 text-center text-sm text-zinc-500">Access your orders and keep your details together.</p><form onSubmit={(event) => void submit(event)} className="mt-8 space-y-5 rounded-2xl border border-zinc-200 bg-white p-6">
    {mode === "register" && <div><label htmlFor="name" className="text-xs font-medium">Full name</label><input id="name" required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-zinc-900" /></div>}
    <div><label htmlFor="email" className="text-xs font-medium">Email address</label><input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-zinc-900" /></div>
    <div><label htmlFor="password" className="text-xs font-medium">Password</label><input id="password" type="password" required minLength={mode === "register" ? 8 : 1} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} className="mt-2 w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-zinc-900" />{mode === "register" && <p className="mt-1 text-xs text-zinc-500">Use at least 8 characters.</p>}</div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <button disabled={submitting} className="w-full rounded-full bg-zinc-900 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-zinc-800 disabled:opacity-60">{submitting ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
    <p className="text-center text-sm text-zinc-500">{mode === "login" ? "New to VirtualFit?" : "Already have an account?"} <Link href={mode === "login" ? "/register" : "/login"} className="font-medium text-zinc-900 underline underline-offset-4">{mode === "login" ? "Register" : "Sign in"}</Link></p>
  </form></section>;
}
