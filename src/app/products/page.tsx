import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductCatalogClient } from "@/features/products/components/ProductCatalogClient";
import type { ProductCategorySlug } from "@/features/products/types";
import { loadStorefrontProducts } from "@/server/services/storefront-catalog.service";

export const dynamic = "force-dynamic";

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    gender?: string;
    q?: string;
  }>;
}

const VALID_CATEGORIES = new Set<ProductCategorySlug>([
  "jackets",
  "hoodies",
  "clothing",
  "smartphones",
  "electronics",
  "audio",
  "accessories",
]);

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const initialCategory: ProductCategorySlug | "all" =
    params.category && VALID_CATEGORIES.has(params.category as ProductCategorySlug)
      ? (params.category as ProductCategorySlug)
      : "all";

  const initialGender: "women" | "men" | "all" =
    params.gender === "women" || params.gender === "men"
      ? params.gender
      : "all";

  const { products, source } = await loadStorefrontProducts();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/products" />
      <main className="flex-1">
        <ProductCatalogClient
          initialCategory={initialCategory}
          initialGender={initialGender}
          initialSearch={params.q ?? ""}
          initialProducts={products}
          catalogSource={source}
        />
      </main>
      <Footer />
    </div>
  );
}
