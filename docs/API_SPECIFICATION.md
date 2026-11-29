
# API Specification

## 1. API Conventions

Use Next.js Route Handlers under:

`src/app/api/`

Use JSON for request and response bodies.

Follow consistent HTTP status codes.

Validate request bodies and query parameters using Zod.

Never expose database errors, stack traces, secrets, or internal implementation details to clients.

## 2. Product Endpoints

### GET /api/products

Retrieve products.

Optional query parameters:
- search
- category
- page
- limit
- sort

Expected response:

```json
{
  "data": [
    {
      "id": "product-id",
      "name": "Classic Jacket",
      "slug": "classic-jacket",
      "description": "Product description",
      "price": "89.99",
      "category": {
        "id": "category-id",
        "name": "Jackets"
      },
      "assets": []
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 1,
    "totalPages": 1
  }
}
```

### GET /api/products/[slug]

Retrieve a single product by slug.

Include:
- Product details.
- Category.
- Available variants.
- Product images.
- Compatible AR model metadata.

Return 404 if the product does not exist or is unavailable.

## 3. Cart Endpoints

### GET /api/cart

Retrieve the current guest or authenticated cart.

### POST /api/cart/items

Add a product variant.

Example request:

```json
{
  "productVariantId": "variant-id",
  "quantity": 1
}
```

Validation:
- Product variant must exist.
- Product must be active.
- Quantity must be a positive integer.
- Requested quantity must not exceed available inventory.

### PATCH /api/cart/items/[id]

Update an existing cart item.

Example:

```json
{
  "quantity": 2
}
```

### DELETE /api/cart/items/[id]

Remove a cart item.

### DELETE /api/cart

Clear the current cart.

## 4. Checkout Endpoint

### POST /api/checkout

For the initial MVP, this endpoint may create a mock order.

It must:
- Validate the cart.
- Retrieve current product prices from the database.
- Verify stock availability.
- Calculate totals on the server.
- Create order records in a database transaction.
- Clear or update the cart only after successful order creation.

The response must clearly identify mock checkout status.

Do not claim that a payment has been processed.

## 5. AR Asset Endpoint

### GET /api/products/[slug]/ar-assets

Retrieve compatible AR assets for a product.

Example response:

```json
{
  "productId": "product-id",
  "supported": true,
  "model": {
    "url": "/models/classic-jacket.glb",
    "format": "glb",
    "version": 1
  }
}
```

If no compatible asset exists:

```json
{
  "productId": "product-id",
  "supported": false,
  "model": null
}
```

Do not return arbitrary filesystem paths or private storage credentials.

## 6. Error Response Format

Use a consistent structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The provided quantity is invalid."
  }
}
```

Expected error categories:
- VALIDATION_ERROR
- NOT_FOUND
- UNAUTHORIZED
- FORBIDDEN
- INSUFFICIENT_STOCK
- CONFLICT
- INTERNAL_SERVER_ERROR

Use appropriate HTTP status codes.

## 7. API Security

- Validate all input.
- Enforce ownership of cart resources.
- Use secure session handling when sessions are implemented.
- Prevent unauthorized access to private records.
- Apply rate limiting where appropriate.
- Avoid leaking internal error information.
- Never trust prices or totals submitted by the client.

## 8. Implementation Rules

- Keep route handlers small.
- Put business logic in server services.
- Put database queries in repositories where useful.
- Reuse Zod schemas.
- Return consistent response structures.
- Document any endpoint changes.
- Do not create endpoints without a real application requirement.
