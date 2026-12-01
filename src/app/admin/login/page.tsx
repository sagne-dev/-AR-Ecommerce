import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/features/admin/components/AdminLoginForm";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50/40">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link
            href="/admin"
            className="flex items-center gap-2 text-zinc-900 transition-opacity hover:opacity-80"
          >
            <span className="font-[family-name:var(--font-serif)] text-xl tracking-[0.18em] text-zinc-900">
              VIRTUALFIT
            </span>
            <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-600">
              Admin
            </span>
          </Link>
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400">
            Control Portal
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-14 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500">
            VirtualFit Admin
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-zinc-900">
            Admin Sign In
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-500">
            Sign in with your administrator credentials to manage products,
            orders, payments, and customers.
          </p>

          <AdminLoginForm />
        </div>
      </main>
    </div>
  );
}
