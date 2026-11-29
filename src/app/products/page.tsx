import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductCatalogClient } from "@/features/products/components/ProductCatalogClient";
import type { ProductCategorySlug } from "@/features/products/types";

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    gender?: string;
    q?: string;
  }>;
}

const VALID_CATEGORIES = new Set<ProductCategorySlug>([
  "jackets",
  "sweaters",
  "hoodies",
  "overcoats",
  "blazers",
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

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header activePath="/products" />
      <main className="flex-1">
        <ProductCatalogClient
          initialCategory={initialCategory}
          initialGender={initialGender}
          initialSearch={params.q ?? ""}
        />
      </main>
      <Footer />
    </div>
  );
}
