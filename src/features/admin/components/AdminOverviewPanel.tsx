"use client";

import { formatPrice } from "@/lib/format";
import type { AdminOverviewData } from "@/server/services/admin-operations.service";

interface AdminOverviewPanelProps {
  overview: AdminOverviewData;
}

export function AdminOverviewPanel({ overview }: AdminOverviewPanelProps) {
  const maxOrders = Math.max(1, ...overview.trends.map((t) => t.orders));
  const maxRevenue = Math.max(1, ...overview.trends.map((t) => t.revenue));

  const kpis = [
    {
      label: "Verified Revenue",
      value: formatPrice(overview.totalRevenue, "ETB"),
      hint: "Sum of SUCCEEDED payments",
    },
    {
      label: "Total Orders",
      value: String(overview.totalOrders),
      hint: "All recorded store orders",
    },
    {
      label: "Total Products",
      value: String(overview.totalProducts),
      hint: "Active & hidden catalog items",
    },
    {
      label: "Registered Customers",
      value: String(overview.registeredCustomers),
      hint: "Unique checkout customers",
    },
    {
      label: "Successful Payments",
      value: String(overview.successfulPayments),
      hint: "Verified completed transactions",
    },
    {
      label: "Pending Payments",
      value: String(overview.pendingPayments),
      hint: "Awaiting payment verification",
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-zinc-200 bg-white p-5"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
              {kpi.label}
            </p>
            <p className="mt-2 text-2xl font-medium tracking-tight text-zinc-900">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-zinc-400">{kpi.hint}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                Order Volume
              </p>
              <h2 className="mt-1 text-base font-medium text-zinc-900">
                Daily Order Trend
              </h2>
            </div>
            <span className="text-xs text-zinc-400">
              {overview.trends.length} active days
            </span>
          </div>

          {overview.trends.length === 0 ? (
            <div className="mt-6 flex h-40 items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60 text-xs text-zinc-500">
              No orders recorded yet. Trends appear once orders are placed.
            </div>
          ) : (
            <div className="mt-6 flex h-44 items-end gap-3 border-b border-zinc-100 pb-3">
              {overview.trends.map((point) => {
                const heightPct = Math.max(
                  8,
                  Math.round((point.orders / maxOrders) * 100),
                );
                return (
                  <div
                    key={point.date}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <span className="text-[11px] font-medium text-zinc-700">
                      {point.orders}
                    </span>
                    <div
                      className="w-full max-w-[36px] rounded-t-lg bg-[#18181B] transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${point.date}: ${point.orders} orders`}
                    />
                    <span className="text-[10px] text-zinc-400">
                      {point.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                Verified Income
              </p>
              <h2 className="mt-1 text-base font-medium text-zinc-900">
                ETB Revenue Trend
              </h2>
            </div>
            <span className="text-xs text-zinc-400">SUCCEEDED only</span>
          </div>

          {overview.trends.length === 0 ? (
            <div className="mt-6 flex h-40 items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60 text-xs text-zinc-500">
              No verified payments yet. Revenue chart updates automatically.
            </div>
          ) : (
            <div className="mt-6 flex h-44 items-end gap-3 border-b border-zinc-100 pb-3">
              {overview.trends.map((point) => {
                const heightPct = Math.max(
                  point.revenue > 0 ? 10 : 4,
                  Math.round((point.revenue / maxRevenue) * 100),
                );
                return (
                  <div
                    key={point.date}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <span className="text-[10px] font-medium text-zinc-700">
                      {point.revenue > 0
                        ? `${Math.round(point.revenue).toLocaleString("en-US")}`
                        : "0"}
                    </span>
                    <div
                      className={`w-full max-w-[36px] rounded-t-lg transition-all ${
                        point.revenue > 0 ? "bg-emerald-700" : "bg-zinc-200"
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${point.date}: ${formatPrice(point.revenue, "ETB")}`}
                    />
                    <span className="text-[10px] text-zinc-400">
                      {point.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activities */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
          Activity Log
        </p>
        <h2 className="mt-1 text-base font-medium text-zinc-900">
          Recent Orders &amp; Transactions
        </h2>

        {overview.recentActivities.length === 0 ? (
          <p className="mt-4 text-xs text-zinc-500">
            No recent order or payment activity recorded in PostgreSQL.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100">
            {overview.recentActivities.map((act) => (
              <li
                key={act.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
              >
                <div>
                  <span className="font-medium text-zinc-900">{act.title}</span>{" "}
                  <span className="text-zinc-500">&bull; {act.subtitle}</span>
                  <p className="text-[11px] text-zinc-400">
                    {new Date(act.timestamp).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-zinc-900">
                    {formatPrice(act.amount, "ETB")}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-700">
                    {act.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
