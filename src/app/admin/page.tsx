import { redirect } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  AdminDashboardClient,
  type AdminProductRecord,
} from "@/features/admin/components/AdminDashboardClient";
import { getAdminSession } from "@/lib/admin-auth";
import { listAdminProducts } from "@/server/services/admin-product.service";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  let initialProducts: AdminProductRecord[] = [];
  let dbConnected = true;
  let dbErrorMessage: string | null = null;

  try {
    const products = await listAdminProducts();
    initialProducts = products.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }));
  } catch {
    dbConnected = false;
    dbErrorMessage =
      "PostgreSQL is currently offline or DATABASE_URL is not configured. Start PostgreSQL and run Prisma migrations to manage live catalog items.";
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/admin" />
      <main className="flex-1 bg-zinc-50/40">
        <AdminDashboardClient
          adminEmail={session.email}
          initialProducts={initialProducts}
          dbConnected={dbConnected}
          dbErrorMessage={dbErrorMessage}
        />
      </main>
      <Footer />
    </div>
  );
}
