export interface CartItem {
  serverCartItemId?: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  sku: string;
  size: string;
  color: string;
  unitPrice: number;
  currency: "USD";
  imageUrl: string;
  quantity: number;
}

export interface AddToCartInput {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  sku: string;
  size: string;
  color: string;
  unitPrice: number;
  currency: "USD";
  imageUrl: string;
  quantity?: number;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  currency: "USD";
}
