import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AuthForm } from "@/features/auth/components/AuthForm";

export default function LoginPage() {
  return <div className="flex min-h-screen flex-col"><Header /><main className="flex-1"><Suspense fallback={<div className="py-16 text-center text-sm text-zinc-500">Loading sign in…</div>}><AuthForm mode="login" /></Suspense></main><Footer /></div>;
}
