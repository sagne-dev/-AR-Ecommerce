"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { formatPrice } from "@/lib/format";
import { getCategoryFormProfile } from "@/features/admin/config/category-fields";
import type { AdminOverviewData } from "@/server/services/admin-operations.service";
import { AdminOverviewPanel } from "./AdminOverviewPanel";
import {
  AdminCustomersPanel,
  AdminOrdersPanel,
  AdminPaymentsPanel,
  type AdminCustomerRecord,
  type AdminOrderRecord,
  type AdminPaymentRecord,
} from "./AdminOperationsPanels";

export interface AdminVariantRecord {
  id: string;
  size: string | null;
  color: string | null;
  sku: string;
  stockQuantity: number;
  isActive: boolean;
}

export interface AdminProductRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAtPrice: string | null;
  currency: "ETB";
  gender: string;
  tryOnSupported: boolean;
  specifications: Record<string, string>;
  isActive: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  imageUrl: string;
  totalStock: number;
  variants: AdminVariantRecord[];
  createdAt: string;
  updatedAt: string;
}

type AdminTab = "overview" | "products" | "orders" | "payments" | "customers";

interface AdminDashboardClientProps {
  adminEmail: string;
  initialProducts: AdminProductRecord[];
  initialOverview: AdminOverviewData;
  initialOrders: AdminOrderRecord[];
  initialPayments: AdminPaymentRecord[];
  initialCustomers: AdminCustomerRecord[];
  dbConnected: boolean;
  dbErrorMessage: string | null;
}

const CATEGORY_OPTIONS = [
  { slug: "jackets", label: "Jackets" },
  { slug: "hoodies", label: "Hoodies" },
  { slug: "clothing", label: "Clothing" },
  { slug: "smartphones", label: "Smartphones" },
  { slug: "electronics", label: "Electronics" },
  { slug: "audio", label: "Audio" },
  { slug: "accessories", label: "Accessories" },
] as const;

const IMAGE_PRESETS = [
  { label: "Clothing — Blazer", url: "/images/solene-blazer.jpg" },
  { label: "Clothing — Hoodie", url: "/images/charcoal-hoodie.jpg" },
  { label: "Clothing — Jacket", url: "/images/cargo-jacket.jpg" },
  { label: "Clothing — Overcoat", url: "/images/hero-camel-coat.jpg" },
  { label: "Smartphones", url: "/images/smartphone-pro.svg" },
  { label: "Electronics", url: "/images/ultrabook-pro.svg" },
  { label: "Audio", url: "/images/studio-headphones.svg" },
  { label: "Accessories", url: "/images/chronograph-watch.svg" },
];

interface VariantDraft {
  size: string;
  color: string;
  sku: string;
  stockQuantity: string;
}

interface SpecDraft {
  key: string;
  value: string;
}

interface ProductFormState {
  name: string;
  categorySlug: string;
  price: string;
  compareAtPrice: string;
  gender: "unisex" | "women" | "men";
  tryOnSupported: boolean;
  isActive: boolean;
  imageUrl: string;
  description: string;
  variants: VariantDraft[];
  specs: SpecDraft[];
}

function buildSpecsForCategory(
  categorySlug: string,
  existing: Record<string, string> = {},
): SpecDraft[] {
  const profile = getCategoryFormProfile(categorySlug);
  const profileKeys = new Set(profile.fields.map((f) => f.key));
  const requiredRows: SpecDraft[] = profile.fields.map((field) => ({
    key: field.key,
    value: existing[field.key] ?? "",
  }));
  const extraRows: SpecDraft[] = Object.entries(existing)
    .filter(([key]) => !profileKeys.has(key))
    .map(([key, value]) => ({ key, value }));
  return [...requiredRows, ...extraRows];
}

function buildEmptyForm(categorySlug = "jackets"): ProductFormState {
  const profile = getCategoryFormProfile(categorySlug);
  return {
    name: "",
    categorySlug,
    price: "",
    compareAtPrice: "",
    gender: "unisex",
    tryOnSupported: profile.tryOnDefault,
    isActive: true,
    imageUrl: profile.defaultImage,
    description: "",
    variants: [
      {
        size: profile.tryOnDefault ? "M" : profile.variantSizePlaceholder.split(" / ")[0] ?? "Standard",
        color: profile.variantColorPlaceholder.split(" / ")[0] ?? "Default",
        sku: "",
        stockQuantity: "10",
      },
    ],
    specs: buildSpecsForCategory(categorySlug),
  };
}

function productToFormState(product: AdminProductRecord): ProductFormState {
  const specs = buildSpecsForCategory(
    product.category.slug,
    product.specifications ?? {},
  );
  return {
    name: product.name,
    categorySlug: product.category.slug,
    price: Number(product.price).toString(),
    compareAtPrice: product.compareAtPrice
      ? Number(product.compareAtPrice).toString()
      : "",
    gender:
      product.gender === "women" || product.gender === "men"
        ? product.gender
        : "unisex",
    tryOnSupported: product.tryOnSupported,
    isActive: product.isActive,
    imageUrl: product.imageUrl,
    description: product.description,
    variants:
      product.variants.length > 0
        ? product.variants.map((v) => ({
            size: v.size ?? "Standard",
            color: v.color ?? "Default",
            sku: v.sku,
            stockQuantity: String(v.stockQuantity),
          }))
        : [{ size: "Standard", color: "Default", sku: "", stockQuantity: "0" }],
    specs: specs.length > 0 ? specs : [{ key: "", value: "" }],
  };
}

export function AdminDashboardClient({
  adminEmail,
  initialProducts,
  initialOverview,
  initialOrders,
  initialPayments,
  initialCustomers,
  dbConnected,
  dbErrorMessage,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [products, setProducts] = useState<AdminProductRecord[]>(initialProducts);
  const [overview, setOverview] = useState<AdminOverviewData>(initialOverview);
  const [orders, setOrders] = useState<AdminOrderRecord[]>(initialOrders);
  const [payments, setPayments] = useState<AdminPaymentRecord[]>(initialPayments);
  const [customers] = useState<AdminCustomerRecord[]>(initialCustomers);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<AdminProductRecord | null>(null);
  const [form, setForm] = useState<ProductFormState>(() => buildEmptyForm());
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isFetchingProduct, setIsFetchingProduct] = useState(false);
  const [sourceUrl, setSourceUrl] = useState("");
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminProductRecord | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category.slug !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.slug.toLowerCase().includes(q) &&
        !p.category.name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, categoryFilter, search]);

  async function handleSignOut() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function openCreateModal() {
    setEditingProduct(null);
    setForm(buildEmptyForm());
    setSourceUrl("");
    setImportMessage(null);
    setErrorMessage(null);
    setModalOpen(true);
  }

  function openEditModal(product: AdminProductRecord) {
    setEditingProduct(product);
    setForm(productToFormState(product));
    setImportMessage(null);
    setErrorMessage(null);
    setModalOpen(true);
  }

  function handleCategoryChangeInForm(nextSlug: string) {
    const nextProfile = getCategoryFormProfile(nextSlug);
    setForm((prev) => {
      const existingMap: Record<string, string> = {};
      for (const s of prev.specs) {
        if (s.key && s.value.trim()) existingMap[s.key] = s.value;
      }
      return {
        ...prev,
        categorySlug: nextSlug,
        tryOnSupported: editingProduct
          ? prev.tryOnSupported
          : nextProfile.tryOnDefault,
        imageUrl: editingProduct ? prev.imageUrl : nextProfile.defaultImage,
        specs: buildSpecsForCategory(nextSlug, existingMap),
      };
    });
  }

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setIsUploadingImage(true);
    setErrorMessage(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body,
      });
      const json = (await response.json()) as {
        data?: { url: string };
        error?: { message?: string };
      };
      if (!response.ok || !json.data?.url) {
        setErrorMessage(json.error?.message ?? "Failed to upload image.");
        return;
      }
      setForm((prev) => ({ ...prev, imageUrl: json.data!.url }));
    } catch {
      setErrorMessage("Network error while uploading image.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function handleFetchProduct() {
    const url = sourceUrl.trim();
    if (!url) {
      setImportMessage("Enter a product page URL first.");
      return;
    }

    setIsFetchingProduct(true);
    setImportMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/admin/products/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = (await response.json()) as {
        data?: {
          title: string | null;
          price: number | null;
          currency: string | null;
          availability: "in_stock" | "out_of_stock" | null;
          description: string | null;
          images: string[];
          brand: string | null;
          sku: string | null;
          source_url: string;
        };
        error?: { message?: string };
      };

      if (!response.ok || !json.data) {
        setImportMessage(json.error?.message ?? "Could not fetch product data.");
        return;
      }

      const imported = json.data;
      if (imported.currency && imported.currency !== "ETB") {
        setImportMessage(
          `Fetched ${imported.currency} pricing. Convert it to ETB using your approved rate before publishing.`,
        );
      } else {
        setImportMessage("Product data fetched. Review every field before publishing.");
      }

      setForm((prev) => ({
        ...prev,
        name: imported.title ?? prev.name,
        price:
          imported.currency === "ETB" && imported.price !== null
            ? String(imported.price)
            : prev.price,
        description: imported.description ?? prev.description,
        imageUrl: imported.images[0] ?? prev.imageUrl,
        specs: buildSpecsForCategory(prev.categorySlug, {
          ...Object.fromEntries(
            prev.specs
              .filter((spec) => spec.key && spec.value.trim())
              .map((spec) => [spec.key, spec.value]),
          ),
          ...(imported.brand ? { Brand: imported.brand } : {}),
          ...(imported.sku ? { SKU: imported.sku } : {}),
          ...(imported.currency ? { "Source Currency": imported.currency } : {}),
          ...(imported.availability
            ? { Availability: imported.availability }
            : {}),
          Source: imported.source_url,
        }),
      }));
    } catch {
      setImportMessage("Network error while fetching the product page.");
    } finally {
      setIsFetchingProduct(false);
    }
  }
  async function handleSaveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    const specifications: Record<string, string> = {};
    for (const row of form.specs) {
      if (row.key.trim() && row.value.trim()) {
        specifications[row.key.trim()] = row.value.trim();
      }
    }

    const payload = {
      name: form.name.trim(),
      categorySlug: form.categorySlug,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice.trim()
        ? Number(form.compareAtPrice)
        : null,
      gender: form.gender,
      tryOnSupported: form.tryOnSupported,
      isActive: form.isActive,
      imageUrl: form.imageUrl.trim(),
      description: form.description.trim(),
      specifications,
      variants: form.variants.map((v) => ({
        size: v.size.trim() || "Standard",
        color: v.color.trim() || "Default",
        sku: v.sku.trim() || undefined,
        stockQuantity: Number(v.stockQuantity || 0),
      })),
    };

    try {
      const endpoint = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : "/api/admin/products";
      const method = editingProduct ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await response.json()) as {
        data?: AdminProductRecord;
        error?: { message?: string };
      };

      if (!response.ok || !json.data) {
        setErrorMessage(json.error?.message ?? "Failed to save product.");
        return;
      }

      if (editingProduct) {
        setProducts((prev) =>
          prev.map((item) => (item.id === json.data!.id ? json.data! : item)),
        );
        setStatusMessage(`Updated "${json.data.name}" and published to website.`);
      } else {
        setProducts((prev) => [json.data!, ...prev]);
        setOverview((prev) => ({
          ...prev,
          totalProducts: prev.totalProducts + 1,
        }));
        setActiveTab("products");
        setStatusMessage(`Published "${json.data.name}" to the website.`);
      }

      setModalOpen(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving product.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/admin/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = (await response.json()) as {
        error?: { message?: string };
      };

      if (!response.ok) {
        setErrorMessage(json.error?.message ?? "Failed to delete product.");
        return;
      }

      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setStatusMessage(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch {
      setErrorMessage("Network error while deleting product.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500">
            Catalog Management
          </p>
          <h1 className="mt-1.5 text-2xl font-medium tracking-tight text-zinc-900 sm:text-3xl">
            Storefront Inventory &amp; ETB Pricing
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Signed in as <span className="font-medium text-zinc-800">{adminEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-full bg-[#18181B] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
          >
            + Add Item
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-full border border-zinc-200 px-4 py-2.5 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-900"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* DB Offline Warning */}
      {!dbConnected && dbErrorMessage && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs leading-relaxed text-amber-900"
        >
          <p className="font-semibold">PostgreSQL Connection Required</p>
          <p className="mt-1">{dbErrorMessage}</p>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
        >
          {statusMessage}
        </div>
      )}

      {errorMessage && !modalOpen && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {/* Navigation Tabs */}
      <nav
        aria-label="Admin sections"
        className="mt-6 flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-4"
      >
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "products", label: `Products (${products.length})` },
            { id: "orders", label: `Orders (${orders.length})` },
            { id: "payments", label: `Payments (${payments.length})` },
            { id: "customers", label: `Customers (${customers.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-[#18181B] text-white"
                : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "overview" && <AdminOverviewPanel overview={overview} />}

      {activeTab === "orders" && (
        <AdminOrdersPanel
          orders={orders}
          onOrderUpdated={(updated) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? updated : o)),
            );
            setStatusMessage(`Order #${updated.id.slice(0, 8)} marked ${updated.status}.`);
          }}
          onError={(msg) => setErrorMessage(msg)}
        />
      )}

      {activeTab === "payments" && (
        <AdminPaymentsPanel
          payments={payments}
          onPaymentUpdated={(updated) => {
            setPayments((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p)),
            );
            setOverview((prev) => {
              const nextPayments = payments.map((p) =>
                p.id === updated.id ? updated : p,
              );
              const succeeded = nextPayments.filter(
                (p) => p.status === "SUCCEEDED",
              );
              return {
                ...prev,
                successfulPayments: succeeded.length,
                pendingPayments: nextPayments.filter(
                  (p) => p.status === "PENDING",
                ).length,
                totalRevenue: succeeded.reduce(
                  (sum, p) => sum + Number(p.amount),
                  0,
                ),
              };
            });
            setStatusMessage(
              `Payment #${updated.id.slice(0, 8)} marked ${updated.status}.`,
            );
          }}
          onError={(msg) => setErrorMessage(msg)}
        />
      )}

      {activeTab === "customers" && (
        <AdminCustomersPanel customers={customers} />
      )}

      {activeTab === "products" && (
        <>
          {/* Filter Toolbar */}
      <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              categoryFilter === "all"
                ? "bg-[#18181B] text-white"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
          >
            All ({products.length})
          </button>
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setCategoryFilter(cat.slug)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                categoryFilter === cat.slug
                  ? "bg-[#18181B] text-white"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          aria-label="Search admin products"
          className="w-full rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:w-64"
        />
      </div>

      {/* Products Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {filteredProducts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-zinc-900">
              {dbConnected
                ? "No products match your filter."
                : "Connect PostgreSQL to load and manage products."}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {dbConnected
                ? "Add a new multi-category product in ETB or adjust your search."
                : "Once PostgreSQL is running, run Prisma migrations and seed or add items here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price (ETB)</th>
                  <th className="px-4 py-3.5">Stock</th>
                  <th className="px-4 py-3.5">Virtual Try-On</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-zinc-50/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <Link
                            href={`/products/${product.slug}`}
                            className="font-medium text-zinc-900 hover:underline"
                          >
                            {product.name}
                          </Link>
                          <p className="text-[11px] text-zinc-400">
                            /{product.slug} &bull; {product.variants.length}{" "}
                            {product.variants.length === 1 ? "variant" : "variants"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-zinc-700">
                      {product.category.name}
                    </td>
                    <td className="px-4 py-4 font-semibold text-zinc-900">
                      {formatPrice(Number(product.price), "ETB")}
                    </td>
                    <td className="px-4 py-4 text-zinc-700">
                      {product.totalStock} units
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          product.tryOnSupported
                            ? "bg-zinc-900 text-white"
                            : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {product.tryOnSupported ? "Try-On Enabled" : "Standard"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          product.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-zinc-100 text-zinc-500"
                        }`}
                      >
                        {product.isActive ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="rounded-full border border-zinc-200 px-3 py-1.5 text-[11px] font-medium text-zinc-700 hover:border-zinc-900 hover:text-zinc-900"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="rounded-full border border-red-200 px-3 py-1.5 text-[11px] font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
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
        </>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
              <h2
                id="admin-product-modal-title"
                className="text-lg font-medium text-zinc-900"
              >
                {editingProduct ? "Edit Item" : "Add New Item"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                ✕
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-5">
              {!editingProduct && (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                    Import from a real product page
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                    Paste a public product URL from a supported store. The importer
                    respects robots.txt, rate limits requests, and only previews
                    data until you publish it.
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="url"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      placeholder="https://store.example.com/products/item"
                      className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs focus:border-zinc-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleFetchProduct()}
                      disabled={isFetchingProduct}
                      className="rounded-full border border-zinc-900 bg-white px-4 py-2.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isFetchingProduct ? "Fetching..." : "Fetch Details"}
                    </button>
                  </div>
                  {importMessage && (
                    <p className="mt-2 text-[11px] leading-relaxed text-zinc-600">
                      {importMessage}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g., Aether Phone 16 Pro"
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                    Category
                  </label>
                  <select
                    value={form.categorySlug}
                    onChange={(e) => handleCategoryChangeInForm(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:outline-none"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                    Price (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    placeholder="12500.00"
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                    Compare-At Price (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={form.compareAtPrice}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        compareAtPrice: e.target.value,
                      }))
                    }
                    placeholder="14500.00"
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* Image Upload & Preview */}
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-4">
                <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                  Item Image (Upload or Path/URL)
                </label>
                <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-white">
                    {/* Use a native image because imported source URLs can come from any approved domain. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.imageUrl || "/images/solene-blazer.jpg"}
                      alt="Item preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-900">
                      <span>
                        {isUploadingImage ? "Uploading..." : "Upload Image"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isUploadingImage}
                        onChange={(e) => {
                          void handleImageUpload(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.imageUrl}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, imageUrl: e.target.value }))
                      }
                      placeholder="/images/uploads/item.jpg or https://..."
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs focus:border-zinc-900 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, imageUrl: preset.url }))
                      }
                      className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[10px] text-zinc-600 hover:border-zinc-900 hover:text-zinc-900"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Category-Specific Required Details */}
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                  {getCategoryFormProfile(form.categorySlug).label} Details
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {getCategoryFormProfile(form.categorySlug).fields.map(
                    (field) => {
                      const currentVal =
                        form.specs.find((s) => s.key === field.key)?.value ?? "";
                      return (
                        <div key={field.key}>
                          <label className="block text-[11px] font-medium text-zinc-700">
                            {field.label}
                            {field.required ? " *" : ""}
                          </label>
                          <input
                            type="text"
                            required={field.required}
                            value={currentVal}
                            onChange={(e) =>
                              setForm((prev) => {
                                const exists = prev.specs.some(
                                  (s) => s.key === field.key,
                                );
                                return {
                                  ...prev,
                                  specs: exists
                                    ? prev.specs.map((s) =>
                                        s.key === field.key
                                          ? { ...s, value: e.target.value }
                                          : s,
                                      )
                                    : [
                                        ...prev.specs,
                                        { key: field.key, value: e.target.value },
                                      ],
                                };
                              })
                            }
                            placeholder={field.placeholder}
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs focus:border-zinc-900 focus:outline-none"
                          />
                        </div>
                      );
                    },
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-3">
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={form.tryOnSupported}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        tryOnSupported: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-zinc-300"
                  />
                  Virtual Try-On Supported (Wearable Clothing)
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-zinc-300"
                  />
                  Visible in Storefront
                </label>
              </div>

              {/* Variants */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-600">
                    Variants &amp; Stock
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        variants: [
                          ...prev.variants,
                          {
                            size: "Standard",
                            color: "Default",
                            sku: "",
                            stockQuantity: "10",
                          },
                        ],
                      }))
                    }
                    className="text-xs font-medium text-zinc-900 underline underline-offset-4"
                  >
                    + Add Variant
                  </button>
                </div>

                <div className="mt-2 space-y-2">
                  {form.variants.map((variant, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-12 items-center gap-2"
                    >
                      <input
                        type="text"
                        placeholder={
                          getCategoryFormProfile(form.categorySlug)
                            .variantSizePlaceholder
                        }
                        value={variant.size}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.map((v, idx) =>
                              idx === index ? { ...v, size: e.target.value } : v,
                            ),
                          }))
                        }
                        className="col-span-4 rounded-lg border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Color / Finish"
                        value={variant.color}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.map((v, idx) =>
                              idx === index ? { ...v, color: e.target.value } : v,
                            ),
                          }))
                        }
                        className="col-span-4 rounded-lg border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Stock"
                        value={variant.stockQuantity}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.map((v, idx) =>
                              idx === index
                                ? { ...v, stockQuantity: e.target.value }
                                : v,
                            ),
                          }))
                        }
                        className="col-span-3 rounded-lg border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        disabled={form.variants.length <= 1}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.filter(
                              (_, idx) => idx !== index,
                            ),
                          }))
                        }
                        className="col-span-1 text-center text-xs text-zinc-400 hover:text-red-600 disabled:opacity-30"
                        aria-label="Remove variant"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-zinc-200 px-5 py-2.5 text-xs font-medium text-zinc-700 hover:border-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-full bg-[#18181B] px-6 py-2.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:bg-zinc-400"
                >
                  {isSaving
                    ? "Publishing..."
                    : editingProduct
                      ? "Save Changes"
                      : "Save & Publish Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-product-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2
              id="delete-product-title"
              className="text-base font-medium text-zinc-900"
            >
              Delete Product
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-zinc-900">
                {deleteTarget.name}
              </span>
              ? Its variants and images will be removed, while any historical
              order snapshots remain preserved.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-900"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="rounded-full bg-red-600 px-5 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:bg-red-300"
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
