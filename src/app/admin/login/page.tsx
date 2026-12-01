import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AdminLoginForm } from "@/features/admin/components/AdminLoginForm";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/admin" />

      <main className="flex flex-1 items-center justify-center px-4 py-14 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500">
            VirtualFit Studio
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-zinc-900">
            Admin Sign In
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-500">
            Sign in with your server-configured administrator credentials to
            manage products, ETB pricing, inventory, and Virtual Try-On flags.
          </p>

          <AdminLoginForm />

          <div className="mt-6 border-t border-zinc-100 pt-5 text-center">
            <Link
              href="/products"
              className="text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900"
            >
              Return to Storefront
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
