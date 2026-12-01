import { fetchNormalizedProduct } from "./product-fetcher/index";

async function main() {
  const url = process.argv[2];
  if (!url) {
    console.error("Usage: node --experimental-strip-types scripts/fetch-product.ts <product-url>");
    process.exit(1);
  }

  try {
    const product = await fetchNormalizedProduct(url);
    console.log(JSON.stringify(product, null, 2));
  } catch (error) {
    console.error(
      "Product fetch failed:",
      error instanceof Error ? error.message : String(error),
    );
    process.exit(1);
  }
}

void main();
