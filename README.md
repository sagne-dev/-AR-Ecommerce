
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

### AR Virtual Try-On
- Live camera access with user permission.
- Real-time body pose detection using MediaPipe.
- Detection of relevant body landmarks.
- 3D garment rendering.
- Garment positioning and scaling based on detected landmarks.
- Product switching inside the fitting room.
- Visual size adjustment.
- Camera start and stop controls.
- Snapshot capture.
- Graceful fallback when camera access is unavailable.

## Technology Stack

| Area | Technology |
|---|---|
| Framework | Next.js App Router |
| UI | React |
| Language | TypeScript |
| Styling | Tailwind CSS |
| 3D Rendering | Three.js |
| React 3D | React Three Fiber |
| 3D Utilities | Drei |
| Pose Tracking | MediaPipe Tasks Vision |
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
