import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import {
  CATEGORIES,
  MOCK_PRODUCTS,
} from "../src/features/products/data/mock-products";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set. Configure .env with a PostgreSQL connection string before seeding.",
    );
  }

  const adapter = new PrismaPg({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  try {
    const categoryIdBySlug = new Map<string, string>();

    for (const category of CATEGORIES) {
      const upserted = await prisma.category.upsert({
        where: { slug: category.slug },
        update: {
          name: category.name,
          description: category.description,
        },
        create: {
          name: category.name,
          slug: category.slug,
          description: category.description,
        },
      });
      categoryIdBySlug.set(category.slug, upserted.id);
    }

    for (const product of MOCK_PRODUCTS) {
      const categoryId = categoryIdBySlug.get(product.category);
      if (!categoryId) continue;

      const upsertedProduct = await prisma.product.upsert({
        where: { slug: product.slug },
        update: {
          name: product.name,
          description: product.description,
          price: product.price.toFixed(2),
          compareAtPrice: product.compareAtPrice
            ? product.compareAtPrice.toFixed(2)
            : null,
          gender: product.gender,
          tryOnSupported: product.tryOnSupported,
          specifications: product.specifications ?? {},
          categoryId,
          isActive: true,
        },
        create: {
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price.toFixed(2),
          compareAtPrice: product.compareAtPrice
            ? product.compareAtPrice.toFixed(2)
            : null,
          gender: product.gender,
          tryOnSupported: product.tryOnSupported,
          specifications: product.specifications ?? {},
          categoryId,
          isActive: true,
        },
      });

      for (const variant of product.variants) {
        await prisma.productVariant.upsert({
          where: { sku: variant.sku },
          update: {
            productId: upsertedProduct.id,
            size: variant.size,
            color: variant.color,
            stockQuantity: variant.stockQuantity,
            isActive: true,
          },
          create: {
            productId: upsertedProduct.id,
            size: variant.size,
            color: variant.color,
            sku: variant.sku,
            stockQuantity: variant.stockQuantity,
            isActive: true,
          },
        });
      }

      const existingAssets = await prisma.productAsset.count({
        where: { productId: upsertedProduct.id },
      });

      if (existingAssets === 0 && product.images.length > 0) {
        await prisma.productAsset.createMany({
          data: product.images.map((url, index) => ({
            productId: upsertedProduct.id,
            type: "PRODUCT_IMAGE" as const,
            url,
            isPrimary: index === 0,
          })),
        });
      }
    }

    console.log(
      `Idempotently seeded ${CATEGORIES.length} categories and ${MOCK_PRODUCTS.length} ETB products.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Database seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
