import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AdminDashboardClient,
  type AdminProductRecord,
} from "@/features/admin/components/AdminDashboardClient";
import type {
  AdminCustomerRecord,
  AdminOrderRecord,
  AdminPaymentRecord,
} from "@/features/admin/components/AdminOperationsPanels";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminOverview,
  listAdminCustomers,
  listAdminOrders,
  listAdminPayments,
  type AdminOverviewData,
} from "@/server/services/admin-operations.service";
import { listAdminProducts } from "@/server/services/admin-product.service";

export const dynamic = "force-dynamic";

const EMPTY_OVERVIEW: AdminOverviewData = {
  totalProducts: 0,
  totalOrders: 0,
  registeredCustomers: 0,
  successfulPayments: 0,
  pendingPayments: 0,
  totalRevenue: 0,
  currency: "ETB",
  trends: [],
  recentActivities: [],
};

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  let initialProducts: AdminProductRecord[] = [];
  let initialOverview: AdminOverviewData = EMPTY_OVERVIEW;
  let initialOrders: AdminOrderRecord[] = [];
  let initialPayments: AdminPaymentRecord[] = [];
  let initialCustomers: AdminCustomerRecord[] = [];
  let dbConnected = true;
  let dbErrorMessage: string | null = null;

  try {
    const [products, overview, orders, payments, customers] = await Promise.all(
      [
        listAdminProducts(),
        getAdminOverview(),
        listAdminOrders(),
        listAdminPayments(),
        listAdminCustomers(),
      ],
    );

    initialProducts = products.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }));
    initialOverview = overview;
    initialOrders = orders;
    initialPayments = payments;
    initialCustomers = customers;
  } catch {
    dbConnected = false;
    dbErrorMessage =
      "PostgreSQL is currently offline or DATABASE_URL is not configured. Start PostgreSQL and run Prisma migrations to manage live catalog, orders, payments, and customers.";
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50/40">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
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
          <span className="text-xs text-zinc-500">{session.email}</span>
        </div>
      </header>

      <main className="flex-1">
        <AdminDashboardClient
          adminEmail={session.email}
          initialProducts={initialProducts}
          initialOverview={initialOverview}
          initialOrders={initialOrders}
          initialPayments={initialPayments}
          initialCustomers={initialCustomers}
          dbConnected={dbConnected}
          dbErrorMessage={dbErrorMessage}
        />
      </main>
    </div>
  );
}
