import * as adminProductRepo from "@/server/repositories/admin-product.repository";
import {
  adminProductCreateSchema,
  adminProductIdSchema,
  adminProductUpdateSchema,
} from "@/server/validators/admin-product.validator";

export interface AdminProductRepositoryPort {
  findAllAdminProducts: typeof adminProductRepo.findAllAdminProducts;
  createAdminProductRecord: typeof adminProductRepo.createAdminProductRecord;
  updateAdminProductRecord: typeof adminProductRepo.updateAdminProductRecord;
  deleteAdminProductRecord: typeof adminProductRepo.deleteAdminProductRecord;
}

function serializeAdminProduct(
  product: Awaited<ReturnType<typeof adminProductRepo.findAllAdminProducts>>[number],
) {
  const totalStock = product.variants.reduce(
    (sum, variant) => sum + variant.stockQuantity,
    0,
  );
  const primaryImage =
    product.assets.find((a) => a.isPrimary)?.url ??
    product.assets[0]?.url ??
    "/images/solene-blazer.jpg";

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price.toString(),
    compareAtPrice: product.compareAtPrice
      ? product.compareAtPrice.toString()
      : null,
    currency: "ETB" as const,
    gender: product.gender ?? "unisex",
    tryOnSupported: product.tryOnSupported,
    specifications:
      product.specifications && typeof product.specifications === "object"
        ? (product.specifications as Record<string, string>)
        : {},
    isActive: product.isActive,
    category: product.category,
    imageUrl: primaryImage,
    totalStock,
    variants: product.variants,
    assets: product.assets,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export async function listAdminProducts(
  filters?: { search?: string; category?: string },
  repo: AdminProductRepositoryPort = adminProductRepo,
) {
  const rows = await repo.findAllAdminProducts(filters);
  return rows.map(serializeAdminProduct);
}

export async function createAdminProduct(
  rawBody: unknown,
  repo: AdminProductRepositoryPort = adminProductRepo,
) {
  const input = adminProductCreateSchema.parse(rawBody);
  const created = await repo.createAdminProductRecord(input);
  return serializeAdminProduct(created);
}

export async function updateAdminProduct(
  rawId: string,
  rawBody: unknown,
  repo: AdminProductRepositoryPort = adminProductRepo,
) {
  const id = adminProductIdSchema.parse(rawId);
  const input = adminProductUpdateSchema.parse(rawBody);
  const updated = await repo.updateAdminProductRecord(id, input);
  return serializeAdminProduct(updated);
}

export async function deleteAdminProduct(
  rawId: string,
  repo: AdminProductRepositoryPort = adminProductRepo,
) {
  const id = adminProductIdSchema.parse(rawId);
  return repo.deleteAdminProductRecord(id);
}
