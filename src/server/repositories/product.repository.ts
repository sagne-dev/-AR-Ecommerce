import type { Prisma } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import type { ProductListQuery } from "@/server/validators/product.validator";

export async function findProducts(query: ProductListQuery) {
  const prisma = getPrismaClient();

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    ...(query.category
      ? {
          category: {
            slug: query.category,
          },
        }
      : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { description: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (query.sort === "price_asc") {
    orderBy = { price: "asc" };
  } else if (query.sort === "price_desc") {
    orderBy = { price: "desc" };
  }

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: query.limit,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        variants: {
          where: { isActive: true },
          orderBy: [{ size: "asc" }, { color: "asc" }],
          select: {
            id: true,
            size: true,
            color: true,
            sku: true,
            stockQuantity: true,
          },
        },
        assets: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: {
            id: true,
            type: true,
            url: true,
            isPrimary: true,
            metadata: true,
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return { items, total };
}

export async function findProductBySlug(slug: string) {
  const prisma = getPrismaClient();

  return prisma.product.findFirst({
    where: {
      slug,
      isActive: true,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      variants: {
        where: { isActive: true },
        orderBy: [{ size: "asc" }, { color: "asc" }],
        select: {
          id: true,
          size: true,
          color: true,
          sku: true,
          stockQuantity: true,
        },
      },
      assets: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          type: true,
          url: true,
          isPrimary: true,
          metadata: true,
        },
      },
    },
  });
}
