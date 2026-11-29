
# System Design

## 1. Architecture Overview

VirtualFit uses a modular full-stack architecture built with Next.js.

The application has five primary areas:

1. Presentation Layer
2. E-commerce Feature Layer
3. AR Virtual Try-On Layer
4. Server and API Layer
5. Database Layer

## 2. High-Level Architecture

```text
                  USER
                    |
                    v
             NEXT.JS APPLICATION
                    |
       +------------+------------+
       |            |            |
       v            v            v
   STOREFRONT      CART       AR FITTING ROOM
       |            |            |
       |            |            v
       |            |      CAMERA VIDEO
       |            |            |
       |            |            v
       |            |      MEDIAPIPE
       |            |            |
       |            |            v
       |            |      POSE LANDMARKS
       |            |            |
       |            |            v
       |            |      AR TRANSFORMS
       |            |            |
       |            |            v
       |            |      THREE.JS SCENE
       |            |            |
       +------------+------------+
                    |
                    v
             NEXT.JS API
                    |
                    v
              SERVER SERVICES
                    |
                    v
               PRISMA ORM
                    |
                    v
               POSTGRESQL
```

## 3. Frontend Architecture

### App Router

Use Next.js App Router for application routing.

Expected routes:

```text
/
 /products
 /products/[slug]
 /categories/[slug]
 /cart
 /checkout
 /try-on
```

The try-on page may also accept a product identifier through a validated query parameter.

### Server Components

Use Server Components for:
- Product catalog loading.
- Product detail loading.
- Static content.
- SEO metadata.
- Initial page rendering.

### Client Components

Use Client Components for:
- Shopping cart interactions.
- Interactive filters.
- Camera access.
- MediaPipe processing.
- Three.js rendering.
- Snapshot capture.
- Interactive fitting controls.

## 4. Feature Modules

### Products

Responsibilities:
- Product listing.
- Product details.
- Search and filtering.
- Product variants.
- Product asset information.

### Cart

Responsibilities:
- Adding products.
- Removing products.
- Quantity updates.
- Subtotal calculations.
- Cart persistence strategy.

### AR Virtual Try-On

Responsibilities:
- Camera lifecycle.
- MediaPipe initialization.
- Pose detection.
- Landmark processing.
- Coordinate transformations.
- Garment loading.
- Three.js rendering.
- Snapshot capture.

The AR module must not directly access the database.

## 5. Backend Architecture

Use Next.js Route Handlers for HTTP APIs.

Organize server functionality into:

- Route handlers: HTTP request and response handling.
- Validators: Input validation using Zod.
- Services: Business rules.
- Repositories: Database queries.
- Prisma: Database access.

Avoid putting complex business logic directly inside route handlers.

## 6. Data Flow

### Product Browsing

1. User opens the product catalog.
2. Server retrieves product data.
3. Server returns the required product information.
4. Client renders the product cards.

### Add to Cart

1. User selects a product and variant.
2. Client submits the selected product and quantity.
3. Server validates the product and variant.
4. Server retrieves the authoritative price.
5. Cart data is updated.
6. Client receives the updated cart.

### Virtual Try-On

1. User opens a supported product.
2. User explicitly starts the camera.
3. Browser requests permission.
4. Camera stream is connected to the video element.
5. MediaPipe processes frames locally.
6. Relevant landmarks are extracted.
7. AR calculations determine garment transforms.
8. Three.js renders the garment over the video.
9. User can change the selected garment or adjust visual scale.
10. Camera and rendering resources are released when the experience ends.

## 7. State Management

Use local React state for isolated component interactions.

Use a shared cart state solution only when required by multiple components.

Do not introduce a large state-management library without a clear architectural need.

Do not store high-frequency pose landmarks in global React state.

## 8. Asset Management

- Store product images in an optimized image storage location.
- Store GLB/GLTF garment models as versioned assets.
- Keep asset metadata associated with products.
- Use compressed textures and optimized 3D models.
- Provide fallback UI when a model is unavailable.

## 9. Architectural Constraints

- Browser-only APIs must not execute during server rendering.
- AR libraries must be loaded safely on the client.
- Database access must remain server-side.
- The AR engine must remain independent from commerce services.
- Camera frames must not be uploaded by default.
- Avoid circular dependencies.
- Avoid unnecessary abstraction.

## 10. Future Scalability

The architecture should allow future additions such as:
- Real payment providers.
- Authentication.
- Order management.
- Product administration.
- Cloud asset storage.
- Advanced garment simulation.
- Analytics.

Do not implement future systems prematurely.
