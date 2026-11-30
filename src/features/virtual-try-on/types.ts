export interface TryOnProductTarget {
  slug: string;
  name: string;
  imageUrl: string;
  categoryLabel: string;
}

export interface TryOnGeneratedResult {
  model: string;
  productSlug: string;
  productName: string;
  generatedImageDataUrl: string;
  caption: string | null;
}
