import { ApiError } from "@/server/errors/api-error";
import * as productRepository from "@/server/repositories/product.repository";
import {
  productListQuerySchema,
  productSlugSchema,
} from "@/server/validators/product.validator";

export interface ProductRepositoryPort {
  findProducts: typeof productRepository.findProducts;
  findProductBySlug: typeof productRepository.findProductBySlug;
}

export async function listProducts(
  rawQuery: Record<string, string | undefined>,
  repo: ProductRepositoryPort = productRepository,
) {
  const query = productListQuerySchema.parse(rawQuery);
  const { items, total } = await repo.findProducts(query);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: items.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price.toString(),
      category: product.category,
      assets: product.assets,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

export async function getProductDetailBySlug(
  rawSlug: string,
  repo: ProductRepositoryPort = productRepository,
) {
  const slug = productSlugSchema.parse(rawSlug);
  const product = await repo.findProductBySlug(slug);

  if (!product) {
    throw new ApiError("NOT_FOUND", "Product not found.", 404);
  }

  return {
    data: {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price.toString(),
      category: product.category,
      variants: product.variants,
      assets: product.assets,
    },
  };
}

export async function getProductArAssetsBySlug(
  rawSlug: string,
  repo: ProductRepositoryPort = productRepository,
) {
  const slug = productSlugSchema.parse(rawSlug);
  const product = await repo.findProductBySlug(slug);

  if (!product) {
    throw new ApiError("NOT_FOUND", "Product not found.", 404);
  }

  const garmentModel = product.assets.find(
    (asset) => asset.type === "GARMENT_MODEL",
  );

  if (!garmentModel) {
    return {
      productId: product.id,
      supported: false,
      model: null,
    };
  }

  return {
    productId: product.id,
    supported: true,
    model: {
      url: garmentModel.url,
      format: "glb",
      version: 1,
    },
  };
}
