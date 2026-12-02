"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/format";

type Customer = { id: string; name: string; email: string };
type Order = {
  id: string;
  status: string;
  total: string;
  currency: "ETB";
  createdAt: string;
  payment: { status: string; method: string; paidAt: string | null } | null;
  items: Array<{ name: string; size: string | null; color: string | null; unitPrice: string; quantity: number }>;
};

export function AccountPageClient() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const meResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const me = await meResponse.json() as { data?: { authenticated?: boolean; customer?: Customer | null } };
        if (!me.data?.authenticated || !me.data.customer) {
          router.replace("/login?next=%2Faccount");
          return;
        }
        const orderResponse = await fetch("/api/account/orders", { cache: "no-store" });
        const payload = await orderResponse.json() as { data?: Order[]; error?: { message?: string } };
        if (!orderResponse.ok) throw new Error(payload.error?.message ?? "Could not load your orders.");
        if (active) {
          setCustomer(me.data.customer);
          setOrders(payload.data ?? []);
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load your account.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div><p className="text-[11px] uppercase tracking-[0.16em] text-zinc-500">Your account</p><h1 className="mt-1 font-[family-name:var(--font-serif)] text-4xl">Order history</h1></div>
        {customer && <div className="flex items-center gap-4"><span className="text-sm text-zinc-600">{customer.name}</span><button onClick={() => void signOut()} className="text-xs underline underline-offset-4">Sign out</button></div>}
      </div>
      {loading && <p className="py-12 text-sm text-zinc-500">Loading your account…</p>}
      {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {!loading && !error && orders.length === 0 && <div className="py-16 text-center"><h2 className="text-lg">No orders yet</h2><p className="mt-2 text-sm text-zinc-500">Your purchases will appear here.</p><Link href="/products" className="mt-5 inline-block rounded-full bg-zinc-900 px-6 py-3 text-xs uppercase tracking-wider text-white">Explore the collection</Link></div>}
      <div className="mt-6 space-y-4">
        {orders.map((order) => <article key={order.id} className="rounded-2xl border border-zinc-200 p-5 sm:p-6"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-mono text-xs text-zinc-500">Order {order.id}</p><p className="mt-1 text-xs text-zinc-500">{new Date(order.createdAt).toLocaleDateString()}</p></div><div className="text-right"><p className="font-medium">{formatPrice(Number(order.total), order.currency)}</p><p className="mt-1 text-xs text-zinc-500">{order.status} · {order.payment?.status ?? "Payment pending"}</p></div></div><ul className="mt-4 divide-y divide-zinc-100 border-t border-zinc-100">{order.items.map((item, index) => <li key={`${order.id}-${index}`} className="flex justify-between gap-3 py-3 text-sm"><span>{item.name}{item.size ? ` · ${item.size}` : ""}{item.color ? ` · ${item.color}` : ""} × {item.quantity}</span><span>{formatPrice(Number(item.unitPrice) * item.quantity, order.currency)}</span></li>)}</ul></article>)}
      </div>
    </section>
  );
}
