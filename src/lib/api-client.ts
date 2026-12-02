export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly isUnavailable: boolean;

  constructor(
    code: string,
    message: string,
    status: number,
    isUnavailable = false,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.isUnavailable = isUnavailable;
  }
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: { code?: string; message?: string } })
    | null;

  if (!response.ok) {
    const code = payload?.error?.code ?? "INTERNAL_SERVER_ERROR";
    const message =
      payload?.error?.message ?? "The server could not complete the request.";
    const isUnavailable = response.status >= 500;
    throw new ApiClientError(code, message, response.status, isUnavailable);
  }

  if (payload === null) {
    throw new ApiClientError(
      "INTERNAL_SERVER_ERROR",
      "Empty response received from server.",
      response.status,
      true,
    );
  }

  return payload;
}

export interface ApiProductListItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAtPrice?: string | null;
  gender?: string | null;
  tryOnSupported?: boolean;
  specifications?: Record<string, string>;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  variants?: Array<{
    id: string;
    size: string | null;
    color: string | null;
    sku: string;
    stockQuantity: number;
  }>;
  assets: Array<{
    id: string;
    type: string;
    url: string;
    isPrimary: boolean;
  }>;
}

export interface ApiProductsResponse {
  data: ApiProductListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiProductDetailResponse {
  data: ApiProductListItem & {
    variants: Array<{
      id: string;
      size: string | null;
      color: string | null;
      sku: string;
      stockQuantity: number;
    }>;
  };
}

export interface ApiCartResponse {
  data: {
    id: string | null;
    items: Array<{
      id: string;
      productVariantId: string;
      productId: string;
      productName: string;
      productSlug: string;
      size: string | null;
      color: string | null;
      sku: string;
      unitPrice: string;
      lineTotal: string;
      quantity: number;
      imageUrl: string | null;
    }>;
    itemCount: number;
    subtotal: string;
    currency: "ETB";
  };
}

export interface ApiCheckoutResponse {
  data: {
    mode: "MOCK_CHECKOUT";
    paymentProcessed: boolean;
    message: string;
    order: {
      id: string;
      status: string;
      subtotal: string;
      total: string;
      currency: string;
      createdAt: string;
      items: Array<{
        id: string;
        productId: string;
        productVariantId: string | null;
        productName: string;
        selectedSize: string | null;
        selectedColor: string | null;
        unitPrice: string;
        quantity: number;
      }>;
    };
  };
}

export async function fetchProductsApi(
  params: {
    search?: string;
    category?: string;
    page?: number;
    limit?: number;
    sort?: string;
  },
  signal?: AbortSignal,
): Promise<ApiProductsResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.category && params.category !== "all") {
    query.set("category", params.category);
  }
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.sort) query.set("sort", params.sort);

  const response = await fetch(`/api/products?${query.toString()}`, {
    method: "GET",
    signal,
  });
  return parseJsonResponse<ApiProductsResponse>(response);
}

export async function fetchProductBySlugApi(
  slug: string,
  signal?: AbortSignal,
): Promise<ApiProductDetailResponse> {
  const response = await fetch(`/api/products/${encodeURIComponent(slug)}`, {
    method: "GET",
    signal,
  });
  return parseJsonResponse<ApiProductDetailResponse>(response);
}

export async function fetchCartApi(
  signal?: AbortSignal,
): Promise<ApiCartResponse> {
  const response = await fetch("/api/cart", { method: "GET", signal });
  return parseJsonResponse<ApiCartResponse>(response);
}

export async function addCartItemApi(
  productVariantId: string,
  quantity: number,
): Promise<ApiCartResponse> {
  const response = await fetch("/api/cart/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productVariantId, quantity }),
  });
  return parseJsonResponse<ApiCartResponse>(response);
}

export async function updateCartItemApi(
  cartItemId: string,
  quantity: number,
): Promise<ApiCartResponse> {
  const response = await fetch(
    `/api/cart/items/${encodeURIComponent(cartItemId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    },
  );
  return parseJsonResponse<ApiCartResponse>(response);
}

export async function removeCartItemApi(
  cartItemId: string,
): Promise<ApiCartResponse> {
  const response = await fetch(
    `/api/cart/items/${encodeURIComponent(cartItemId)}`,
    { method: "DELETE" },
  );
  return parseJsonResponse<ApiCartResponse>(response);
}

export async function clearCartApi(): Promise<ApiCartResponse> {
  const response = await fetch("/api/cart", { method: "DELETE" });
  return parseJsonResponse<ApiCartResponse>(response);
}

export async function submitChapaCheckoutApi(payload: {
  customerNote?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerCity?: string;
}): Promise<{ data: { checkoutUrl: string; txRef: string; orderId: string } }> {
  const response = await fetch("/api/checkout?mode=chapa", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(response);
}

export async function submitMockCheckoutApi(payload: {
  customerNote?: string;
  customerName?: string;
  customerEmail?: string;
  customerCity?: string;
}): Promise<ApiCheckoutResponse> {
  const response = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<ApiCheckoutResponse>(response);
}
