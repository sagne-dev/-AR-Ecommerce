
# Database Schema

## 1. Database

Use PostgreSQL with Prisma ORM.

The database must support products, product variants, product assets, shopping carts, cart items, orders, and order items.

## 2. Core Entities

### Product

Represents a clothing product.

Fields:
- id: UUID
- name: String
- slug: Unique String
- description: String
- price: Decimal
- categoryId: UUID
- isActive: Boolean
- createdAt: DateTime
- updatedAt: DateTime

### Category

Represents a product category.

Fields:
- id: UUID
- name: String
- slug: Unique String
- description: Optional String
- createdAt: DateTime
- updatedAt: DateTime

### ProductVariant

Represents an available product option.

Fields:
- id: UUID
- productId: UUID
- size: Optional String
- color: Optional String
- sku: Unique String
- stockQuantity: Integer
- isActive: Boolean

### ProductAsset

Stores product image and 3D model references.

Fields:
- id: UUID
- productId: UUID
- type: Enum
- url: String
- isPrimary: Boolean
- metadata: Optional JSON
- createdAt: DateTime

Asset types may include:
- PRODUCT_IMAGE
- GARMENT_MODEL
- TEXTURE

### Cart

Represents a shopping cart.

Fields:
- id: UUID
- userId: Optional UUID
- sessionId: Optional String
- createdAt: DateTime
- updatedAt: DateTime

For the MVP, support guest carts. Do not require account creation for basic shopping.

### CartItem

Fields:
- id: UUID
- cartId: UUID
- productVariantId: UUID
- quantity: Integer
- createdAt: DateTime
- updatedAt: DateTime

Ensure duplicate cart entries for the same variant are handled consistently.

### Order

Represents a submitted customer order.

Fields:
- id: UUID
- userId: Optional UUID
- status: Enum
- subtotal: Decimal
- total: Decimal
- currency: String
- createdAt: DateTime
- updatedAt: DateTime

### OrderItem

Stores an order-time snapshot.

Fields:
- id: UUID
- orderId: UUID
- productId: UUID
- productVariantId: Optional UUID
- productName: String
- selectedSize: Optional String
- selectedColor: Optional String
- unitPrice: Decimal
- quantity: Integer

Order items must preserve the product name and price at the time of ordering.

## 3. Relationships

- One Category has many Products.
- One Product belongs to one Category.
- One Product has many ProductVariants.
- One Product has many ProductAssets.
- One Cart has many CartItems.
- One ProductVariant can appear in many CartItems.
- One Order has many OrderItems.

## 4. Data Integrity

- Use UUID primary keys.
- Use appropriate unique constraints.
- Use foreign keys.
- Add indexes for frequently queried fields.
- Use Decimal for monetary values.
- Never use floating-point arithmetic for authoritative prices.
- Validate quantities as positive integers.
- Use database transactions for multi-step order operations.
- Prevent invalid stock updates.

## 5. Commerce Rules

- Product prices must be read from the database.
- Never trust client-submitted prices.
- Recalculate order totals on the server.
- Validate inventory before order creation.
- Preserve historical order item information.
- Do not delete historical order records when products change.

## 6. AR Asset Rules

A product may have an optional garment model.

The model URL must reference a valid, supported GLB or GLTF asset.

Store asset metadata where necessary, such as:
- Model format.
- Model version.
- Preview compatibility.
- Original scale information.
- Coordinate and orientation information.

A product without a compatible 3D asset must remain purchasable. Its try-on action should be disabled or replaced with a clear explanation.

## 7. MVP Boundaries

The first release may use seeded products and guest carts.

Do not introduce authentication, addresses, payment records, or complex order management until those features are actually required.

If these features are added later, update this document and create the corresponding Prisma migrations.

## 8. Prisma Requirements

- Keep schema definitions in `prisma/schema.prisma`.
- Use migrations for database changes.
- Never modify production database structure manually without a migration plan.
- Seed development data using a repeatable seed script.
- Do not commit database credentials.
