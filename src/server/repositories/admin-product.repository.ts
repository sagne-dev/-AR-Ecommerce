import type { Prisma } from "@/generated/prisma/client";
import { CATEGORIES } from "@/features/products/data/mock-products";
import { getPrismaClient } from "@/lib/prisma";
import { ApiError } from "@/server/errors/api-error";
import {
  slugifyProductName,
  type AdminProductCreateInput,
  type AdminProductUpdateInput,
  type AdminVariantInput,
} from "@/server/validators/admin-product.validator";

function buildVariantSku(
  productSlug: string,
  variant: AdminVariantInput,
  index: number,
): string {
  if (variant.sku && variant.sku.trim().length > 0) {
    return variant.sku.trim().toUpperCase();
  }
  const slugPart = productSlug
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  const colorPart = (variant.color || "DEF")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 3)
    .toUpperCase();
  const sizePart = (variant.size || "STD")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${slugPart}-${colorPart}-${sizePart}-${index + 1}${suffix}`;
}

async function ensureCategory(
  tx: Prisma.TransactionClient,
  categorySlug: string,
) {
  const existing = await tx.category.findUnique({
    where: { slug: categorySlug },
  });
  if (existing) return existing;

  const meta = CATEGORIES.find((c) => c.slug === categorySlug);
  return tx.category.create({
    data: {
      slug: categorySlug,
      name: meta?.name ?? categorySlug,
      description: meta?.description ?? null,
    },
  });
}

export async function findAllAdminProducts(filters?: {
  search?: string;
  category?: string;
}) {
  const prisma = getPrismaClient();
  const where: Prisma.ProductWhereInput = {
    ...(filters?.category && filters.category !== "all"
      ? { category: { slug: filters.category } }
      : {}),
    ...(filters?.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: "insensitive" } },
            { slug: { contains: filters.search, mode: "insensitive" } },
            { description: { contains: filters.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.product.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    include: {
      category: {
        select: { id: true, name: true, slug: true },
      },
      variants: {
        orderBy: [{ size: "asc" }, { color: "asc" }],
        select: {
          id: true,
          size: true,
          color: true,
          sku: true,
          stockQuantity: true,
          isActive: true,
        },
      },
      assets: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          type: true,
          url: true,
          isPrimary: true,
        },
      },
    },
  });
}

export async function createAdminProductRecord(input: AdminProductCreateInput) {
  const prisma = getPrismaClient();

  return prisma.$transaction(async (tx) => {
    const category = await ensureCategory(tx, input.categorySlug);
    const baseSlug = input.slug ?? slugifyProductName(input.name);
    const existingWithSlug = await tx.product.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const finalSlug = existingWithSlug
      ? `${baseSlug}-${Date.now().toString(36)}`
      : baseSlug;

    const product = await tx.product.create({
      data: {
        name: input.name,
        slug: finalSlug,
        description: input.description,
        price: input.price.toFixed(2),
        compareAtPrice:
          input.compareAtPrice !== null && input.compareAtPrice !== undefined
            ? input.compareAtPrice.toFixed(2)
            : null,
        gender: input.gender,
        tryOnSupported: input.tryOnSupported,
        specifications: input.specifications ?? {},
        categoryId: category.id,
        isActive: input.isActive,
        variants: {
          create: input.variants.map((variant, index) => ({
            size: variant.size || "Standard",
            color: variant.color || "Default",
            sku: buildVariantSku(finalSlug, variant, index),
            stockQuantity: variant.stockQuantity,
            isActive: true,
          })),
        },
        assets: {
          create: [
            {
              type: "PRODUCT_IMAGE",
              url: input.imageUrl,
              isPrimary: true,
            },
          ],
        },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: true,
        assets: true,
      },
    });

    return product;
  });
}

export async function updateAdminProductRecord(
  id: string,
  input: AdminProductUpdateInput,
) {
  const prisma = getPrismaClient();

  return prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id },
      include: { variants: true, assets: true },
    });

    if (!existing) {
      throw new ApiError("NOT_FOUND", "Product not found.", 404);
    }

    let categoryId = existing.categoryId;
    if (input.categorySlug) {
      const category = await ensureCategory(tx, input.categorySlug);
      categoryId = category.id;
    }

    await tx.product.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.price !== undefined ? { price: input.price.toFixed(2) } : {}),
        ...(input.compareAtPrice !== undefined
          ? {
              compareAtPrice:
                input.compareAtPrice !== null
                  ? input.compareAtPrice.toFixed(2)
                  : null,
            }
          : {}),
        ...(input.gender !== undefined ? { gender: input.gender } : {}),
        ...(input.tryOnSupported !== undefined
          ? { tryOnSupported: input.tryOnSupported }
          : {}),
        ...(input.specifications !== undefined
          ? { specifications: input.specifications }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        categoryId,
      },
    });

    if (input.imageUrl !== undefined) {
      const primaryAsset = existing.assets.find((a) => a.isPrimary);
      if (primaryAsset) {
        await tx.productAsset.update({
          where: { id: primaryAsset.id },
          data: { url: input.imageUrl },
        });
      } else {
        await tx.productAsset.create({
          data: {
            productId: id,
            type: "PRODUCT_IMAGE",
            url: input.imageUrl,
            isPrimary: true,
          },
        });
      }
    }

    if (input.variants !== undefined) {
      await tx.productVariant.deleteMany({ where: { productId: id } });
      await tx.productVariant.createMany({
        data: input.variants.map((variant, index) => ({
          productId: id,
          size: variant.size || "Standard",
          color: variant.color || "Default",
          sku: buildVariantSku(existing.slug, variant, index),
          stockQuantity: variant.stockQuantity,
          isActive: true,
        })),
      });
    }

    return tx.product.findUniqueOrThrow({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { orderBy: [{ size: "asc" }, { color: "asc" }] },
        assets: { orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] },
      },
    });
  });
}

export async function deleteAdminProductRecord(id: string) {
  const prisma = getPrismaClient();

  return prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!existing) {
      throw new ApiError("NOT_FOUND", "Product not found.", 404);
    }

    await tx.product.delete({ where: { id } });
    return existing;
  });
}
