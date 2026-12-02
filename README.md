
# VirtualFit — E-commerce with AR Virtual Try-On

## Overview

VirtualFit is a modern e-commerce web application that allows users to browse products, explore product details, and preview selected garments using a real-time camera-based AR Virtual Try-On experience.

The application combines a modern shopping experience with browser-based computer vision and 3D rendering.

## Core Features

### E-commerce
- Responsive homepage and product catalog.
- Product detail pages.
- Product categories and filtering.
- Product variants such as available sizes and colors.
- Shopping cart.
- Cart quantity management.
- Product availability and pricing.
- Checkout interface.

### Virtual Try-On
- Gemini image-based Virtual Try-On widget using an uploaded or locally captured customer photo.
- Camera frames are processed locally; no photo is uploaded until the user accepts a captured/uploaded photo and starts try-on generation.
- Requires a server-only `GEMINI_API_KEY`; the default model is `gemini-2.5-flash-image` and can be overridden with `GEMINI_TRYON_MODEL`.

### Production integrations
- Customer accounts use JWTs stored in secure HTTP-only cookies; admin authentication remains a separate secure HTTP-only session.
- Product image uploads use Cloudinary when its server credentials are configured, with the existing local upload path retained for local development.
- Chapa payment initialization and callback verification are available for ETB payments. The current checkout remains explicitly mock until the live payment UI/order state transition is enabled.
- Resend email and Twilio SMS adapters are available for order notifications and safely no-op when their credentials are absent.
- Recommended deployment is Vercel for the Next.js application with managed PostgreSQL on Render, Neon, Supabase, or an equivalent provider.

## Technology Stack

| Area | Technology |
|---|---|
| Framework | Next.js App Router |
| UI | React |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | PostgreSQL |
| ORM | Prisma |
| Validation | Zod |
| Testing | Vitest, Playwright |

## Getting Started

### Requirements

- Node.js LTS
- npm
- PostgreSQL
- A modern browser
- A webcam for the AR experience

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file based on `.env.example`.

Example:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/virtualfit"
```

Never commit real credentials.

### Database Setup

After configuring PostgreSQL:

```bash
npx prisma generate
npx prisma migrate dev
```

### Development

```bash
npm run dev
```

Open:

http://localhost:3000

### Quality Checks

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Use only scripts that actually exist in `package.json`. If a script is missing, add it appropriately and document it.

## Project Structure

```text
src/
  app/
    page.tsx
    products/
    cart/
    try-on/
    api/

  components/
    ui/
    layout/
    products/

  features/
    products/
    cart/
    ar-try-on/
      components/
      hooks/
      engine/
      calculations/
      models/
      types/
      utils/

  server/
    services/
    repositories/
    validators/

  lib/
    prisma.ts
    utils.ts

  types/

prisma/
  schema.prisma

docs/
  PRD.md
  SYSTEM_DESIGN.md
  DATABASE_SCHEMA.md
  API_SPECIFICATION.md
  AR_TECHNICAL_DESIGN.md
  SECURITY.md
  TESTING_STRATEGY.md
  DEPLOYMENT.md

tests/
  unit/
  integration/
  e2e/
```

The actual structure may evolve, but architectural changes must be documented.

## Important Limitations

The initial AR implementation is a visual fitting preview based on body pose landmarks.

It is not automatically:
- A professional body measurement system.
- A guarantee of real garment fit.
- A physically accurate cloth simulation.
- A replacement for trying on clothing physically.

The accuracy of the experience depends on camera quality, lighting, body visibility, garment assets, and tracking performance.

## Development Status

This project is developed incrementally.

Do not mark features as complete until they have been implemented and tested.
