"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";

export interface AdminOrderRecord {
  id: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED";
  subtotal: string;
  total: string;
  currency: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    city: string | null;
  } | null;
  items: Array<{
    id: string;
    productName: string;
    selectedSize: string | null;
    selectedColor: string | null;
    unitPrice: string;
    quantity: number;
  }>;
  payment: {
    id: string;
    status: "PENDING" | "SUCCEEDED" | "FAILED" | "REFUNDED";
    amount: string;
    currency: string;
    method: string;
    paidAt: string | null;
  } | null;
  createdAt: string;
}

export interface AdminPaymentRecord {
  id: string;
  orderId: string;
  orderStatus: string;
  amount: string;
  currency: string;
  status: "PENDING" | "SUCCEEDED" | "FAILED" | "REFUNDED";
  method: string;
  customer: {
    id: string;
    name: string;
    email: string;
  } | null;
  paidAt: string | null;
  createdAt: string;
}

export interface AdminCustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  orderCount: number;
  totalSpent: number;
  currency: "ETB";
  createdAt: string;
  orders: Array<{
    id: string;
    status: string;
    total: string;
    currency: string;
    paymentStatus: string;
    createdAt: string;
  }>;
}

export function AdminOrdersPanel({
  orders,
  onOrderUpdated,
  onError,
}: {
  orders: AdminOrderRecord[];
  onOrderUpdated: (updated: AdminOrderRecord) => void;
  onError: (msg: string) => void;
}) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function changeStatus(
    id: string,
    status: "PENDING" | "CONFIRMED" | "CANCELLED",
  ) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as {
        data?: AdminOrderRecord;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        onError(json.error?.message ?? "Failed to update order status.");
        return;
      }
      onOrderUpdated(json.data);
    } catch {
      onError("Network error while updating order status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      {orders.length === 0 ? (
        <div className="px-6 py-16 text-center text-xs text-zinc-500">
          No orders recorded yet. Orders created via checkout appear here.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-5 py-3.5">Order</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-zinc-50/60">
                  <td className="px-5 py-4">
                    <span className="font-mono font-medium text-zinc-900">
                      #{order.id.slice(0, 8)}
                    </span>
                    <p className="text-[11px] text-zinc-400">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-zinc-900">
                      {order.customer?.name ?? "Guest Customer"}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {order.customer?.email ?? "No email"}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-zinc-600">
                    {order.items
                      .map((i) => `${i.productName} ×${i.quantity}`)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-4 font-semibold text-zinc-900">
                    {formatPrice(Number(order.total), "ETB")}
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-700">
                      {order.payment?.status ?? "PENDING"}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        order.status === "CONFIRMED"
                          ? "bg-emerald-50 text-emerald-700"
                          : order.status === "CANCELLED"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={
                          updatingId === order.id || order.status === "CONFIRMED"
                        }
                        onClick={() => changeStatus(order.id, "CONFIRMED")}
                        className="rounded-full border border-zinc-200 px-3 py-1 text-[11px] font-medium text-zinc-800 hover:border-zinc-900 disabled:opacity-40"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={
                          updatingId === order.id || order.status === "CANCELLED"
                        }
                        onClick={() => changeStatus(order.id, "CANCELLED")}
                        className="rounded-full border border-red-200 px-3 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
                      >
                        Cancel
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminPaymentsPanel({
  payments,
  onPaymentUpdated,
  onError,
}: {
  payments: AdminPaymentRecord[];
  onPaymentUpdated: (updated: AdminPaymentRecord) => void;
  onError: (msg: string) => void;
}) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const verifiedTotal = payments
    .filter((p) => p.status === "SUCCEEDED")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  async function changeStatus(
    id: string,
    status: "PENDING" | "SUCCEEDED" | "FAILED" | "REFUNDED",
  ) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as {
        data?: AdminPaymentRecord;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        onError(json.error?.message ?? "Failed to update payment status.");
        return;
      }
      onPaymentUpdated(json.data);
    } catch {
      onError("Network error while updating payment status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white px-6 py-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Verified Revenue (SUCCEEDED)
          </p>
          <p className="mt-1 text-xl font-medium text-zinc-900">
            {formatPrice(verifiedTotal, "ETB")}
          </p>
        </div>
        <span className="text-xs text-zinc-500">
          {payments.length} total transactions
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {payments.length === 0 ? (
          <div className="px-6 py-16 text-center text-xs text-zinc-500">
            No payment transactions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                  <th className="px-5 py-3.5">Transaction</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Verify / Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-zinc-50/60">
                    <td className="px-5 py-4">
                      <span className="font-mono font-medium text-zinc-900">
                        #{payment.id.slice(0, 8)}
                      </span>
                      <p className="text-[11px] text-zinc-400">
                        Order #{payment.orderId.slice(0, 8)} &bull;{" "}
                        {payment.method}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-zinc-900">
                        {payment.customer?.name ?? "Guest"}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {payment.customer?.email ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-semibold text-zinc-900">
                      {formatPrice(Number(payment.amount), "ETB")}
                    </td>
                    <td className="px-4 py-4 text-zinc-600">
                      {new Date(
                        payment.paidAt ?? payment.createdAt,
                      ).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          payment.status === "SUCCEEDED"
                            ? "bg-emerald-50 text-emerald-700"
                            : payment.status === "FAILED" ||
                                payment.status === "REFUNDED"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={
                            updatingId === payment.id ||
                            payment.status === "SUCCEEDED"
                          }
                          onClick={() => changeStatus(payment.id, "SUCCEEDED")}
                          className="rounded-full border border-zinc-200 px-3 py-1 text-[11px] font-medium text-zinc-800 hover:border-zinc-900 disabled:opacity-40"
                        >
                          Verify Paid
                        </button>
                        <button
                          type="button"
                          disabled={
                            updatingId === payment.id ||
                            payment.status === "REFUNDED"
                          }
                          onClick={() => changeStatus(payment.id, "REFUNDED")}
                          className="rounded-full border border-red-200 px-3 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
                        >
                          Refund
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminCustomersPanel({
  customers,
}: {
  customers: AdminCustomerRecord[];
}) {
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      {customers.length === 0 ? (
        <div className="px-6 py-16 text-center text-xs text-zinc-500">
          No registered customers yet. Customers are recorded automatically on
          checkout.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-4 py-3.5">City / Contact</th>
                <th className="px-4 py-3.5">Orders</th>
                <th className="px-4 py-3.5">Verified Spending</th>
                <th className="px-5 py-3.5">Recent Orders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {customers.map((customer) => (
                <tr key={customer.id} className="hover:bg-zinc-50/60">
                  <td className="px-5 py-4">
                    <p className="font-medium text-zinc-900">{customer.name}</p>
                    <p className="text-[11px] text-zinc-500">
                      {customer.email}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-zinc-600">
                    {customer.city ?? "—"}
                    {customer.phone ? ` · ${customer.phone}` : ""}
                  </td>
                  <td className="px-4 py-4 font-medium text-zinc-900">
                    {customer.orderCount}
                  </td>
                  <td className="px-4 py-4 font-semibold text-zinc-900">
                    {formatPrice(customer.totalSpent, "ETB")}
                  </td>
                  <td className="px-5 py-4 text-zinc-600">
                    {customer.orders.length === 0
                      ? "—"
                      : customer.orders
                          .slice(0, 3)
                          .map(
                            (o) =>
                              `#${o.id.slice(0, 6)} (${o.status}, ${formatPrice(Number(o.total), "ETB")})`,
                          )
                          .join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
