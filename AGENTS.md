
# Engineering Rules and Agent Instructions

## 1. Project Mission

Build a modern, responsive e-commerce web application with a real-time, live-camera AR Virtual Try-On experience.

The application must combine:
- A professional e-commerce storefront.
- Product browsing and product details.
- A functional shopping cart.
- A real-time camera-based virtual fitting room.
- Interactive 3D garment rendering.
- A clean, accessible, responsive user interface.

The goal is maintainable, production-minded software—not a static demo or a collection of disconnected UI screens.

## 2. Required Technology Stack

Use the following technologies unless a documented technical reason requires a change.

- Next.js with App Router
- React
- TypeScript with strict mode
- Tailwind CSS
- Three.js
- @react-three/fiber
- @react-three/drei
- @mediapipe/tasks-vision
- PostgreSQL
- Prisma ORM
- Zod for input validation
- Vitest for unit and integration tests
- Playwright for end-to-end tests

Do not introduce alternative libraries without explaining:
1. Why they are necessary.
2. What problem they solve.
3. Whether an existing dependency can already solve the problem.

## 3. Architecture Rules

- Use a feature-based, modular architecture.
- Keep UI components separate from business logic.
- Keep database access on the server.
- Keep secrets and private credentials out of client-side code.
- Use Server Components by default.
- Use Client Components only when browser APIs, user interaction, or client-side state require them.
- Keep AR processing inside dedicated client-side modules.
- Avoid unnecessary global state.
- Avoid oversized components and duplicated logic.
- Use reusable components and clearly defined TypeScript types.
- Validate external and user-provided data.

## 4. Coding Standards

- Use strict TypeScript.
- Avoid `any`; use explicit types or `unknown` with validation.
- Use meaningful variable, function, component, and file names.
- Keep functions focused on one responsibility.
- Handle loading, empty, success, and error states.
- Do not leave unexplained TODOs or placeholder implementations.
- Do not use fake functionality while presenting it as a working feature.
- Do not silently remove existing features.
- Do not duplicate existing components or utilities.
- Follow the existing project conventions.

## 5. AR and Camera Rules

- Camera access must begin only after an explicit user action.
- Explain why camera permission is needed.
- Handle permission denial and unavailable cameras gracefully.
- Do not upload, record, or store camera footage by default.
- Process camera frames locally in the browser.
- Stop every MediaStream track when the user exits the fitting room.
- Cancel animation frames and dispose of Three.js resources during cleanup.
- Prevent multiple camera streams from running simultaneously.
- Handle component unmounting and route changes safely.
- Avoid updating React state on every camera frame.
- Keep high-frequency tracking and rendering in efficient processing loops.
- Use normalized pose landmarks and documented coordinate transformations.
- Do not describe visual garment scaling as an accurate body measurement.
- Do not claim realistic cloth simulation unless it is actually implemented.

## 6. Product and Commerce Rules

- Product prices must be controlled by server-side data.
- Never trust prices sent by the browser.
- Validate product IDs, quantities, and variants.
- Use consistent currency formatting.
- Keep product and cart logic separate from AR logic.
- Do not expose private customer information.
- Clearly identify mock checkout functionality.

## 7. Agent Workflow

Before implementing a feature:

1. Inspect the existing project structure.
2. Read this file and the relevant documentation.
3. Understand the current implementation.
4. Identify dependencies and affected files.
5. Propose a short implementation plan.
6. Implement in small, reviewable steps.
7. Run relevant tests and type checks.
8. Report changed files and remaining limitations.

Do not rewrite the entire project to implement a small feature.

Do not make large architectural changes without explaining the reason and obtaining approval.

## 8. Quality Requirements

Before considering work complete, verify:

- TypeScript compilation succeeds.
- ESLint succeeds.
- Relevant tests pass.
- The application builds successfully.
- No obvious console errors remain.
- Responsive layouts work.
- Loading and error states are implemented.
- Camera resources are cleaned up.
- No secrets are committed.
- Documentation reflects actual implementation.

## 9. Git Rules

- Do not overwrite unrelated user changes.
- Do not delete files without checking their purpose.
- Do not force-push.
- Do not rewrite Git history unless explicitly requested.
- Use descriptive commit messages when asked to commit.
- Keep changes focused and reviewable.

## 10. Communication

When completing a task, report:

1. What was implemented.
2. Files created or modified.
3. Important technical decisions.
4. Tests and checks performed.
5. Known limitations.
6. Recommended next step.

Be honest about incomplete functionality. Never claim a feature works without verifying it.


## Design and UI Standards

The visual design of this application must closely follow the four visual reference images provided by the user.

These four images are the primary design references and must guide the entire application's visual direction.

### Design Requirements

1. Treat the four reference images as the source of truth for the visual design.
2. Reproduce their visual style, layout, spacing, proportions, typography, colors, backgrounds, imagery, borders, shadows, and overall aesthetic as closely as possible.
3. Do not replace the reference design with a generic e-commerce template.
4. Do not independently invent a different design direction.
5. Maintain visual consistency across the homepage, product catalog, product detail pages, shopping cart, and AR Virtual Fitting Room.
6. Make the design responsive without losing the original visual identity.
7. Use consistent design tokens for colors, spacing, typography, border radii, and shadows.
8. Use high-quality product photography and carefully selected visual assets.
9. Avoid unnecessary gradients, excessive animations, cluttered layouts, and inconsistent component styles.
10. Prioritize clean visual hierarchy, whitespace, alignment, readability, and professional presentation.

### Reference Fidelity

Before implementing the UI:

- Inspect all four reference images carefully.
- Identify the shared design language.
- Analyze the individual layout and component patterns.
- Establish a consistent design system based on the references.
- Determine how each reference should influence the relevant application sections.

Do not merely take inspiration from the images. Reproduce their design direction as faithfully as possible while adapting the layouts to the application's actual functionality.

If a reference image is unavailable, ask the user to provide it again rather than guessing its design.

### Implementation Quality

- Build reusable UI components.
- Avoid duplicated styling.
- Use consistent responsive breakpoints.
- Ensure buttons, navigation, cards, and interactive elements have polished hover, focus, and active states.
- Keep animations subtle and intentional.
- Do not sacrifice usability or accessibility for visual similarity.

### Final Visual Review

After implementation, compare the actual application against all four reference images.

Identify and correct:
- Incorrect spacing.
- Different typography.
- Inconsistent colors.
- Misaligned elements.
- Incorrect proportions.
- Missing visual details.
- Unnecessary design changes.

The result should feel like one cohesive, professionally designed product, not several unrelated pages.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
