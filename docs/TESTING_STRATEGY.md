
# Testing Strategy

## 1. Objective

Maintain application reliability through automated and manual testing.

Every important feature must have appropriate tests.

Do not claim a feature is complete merely because the page renders.

## 2. Testing Tools

- Vitest for unit tests.
- React Testing Library for component tests.
- Playwright for end-to-end tests.
- TypeScript for static type checking.
- ESLint for code quality.

## 3. Unit Testing

Test isolated business logic and utility functions.

Examples:
- Price calculations.
- Cart quantity calculations.
- Product filtering.
- Input validation.
- Coordinate transformations.
- Garment transform calculations.
- Landmark validation.
- Landmark smoothing.

AR calculations must be tested independently from the rendering engine where possible.

## 4. Component Testing

Test important user interface components.

Examples:
- ProductCard.
- ProductDetails.
- CartItem.
- CartSummary.
- TryOnControls.
- CameraPermissionMessage.
- LoadingState.
- ErrorState.

Verify:
- Correct rendering.
- User interactions.
- Empty states.
- Error states.
- Accessible labels.
- Responsive behavior where practical.

## 5. API and Integration Testing

Test:
- Product retrieval.
- Product detail retrieval.
- Cart creation.
- Adding cart items.
- Updating quantities.
- Removing items.
- Invalid requests.
- Missing products.
- Insufficient stock.
- Server-side price calculations.
- Order creation transactions.

Use a dedicated test database.

Do not run destructive tests against production data.

## 6. AR Testing

Test the AR pipeline in isolated stages.

### Camera

Verify:
- Permission granted.
- Permission denied.
- No camera available.
- Camera initialization failure.
- Camera shutdown.
- Cleanup after unmount.

Mock browser media APIs in automated tests where appropriate.

### Pose Tracking

Verify:
- Valid landmarks.
- No landmarks detected.
- Missing landmarks.
- Low-confidence landmarks.
- Invalid coordinate values.
- Temporary tracking loss.

Use test fixtures rather than relying on a real webcam for every automated test.

### Garment Transformations

Verify:
- Correct horizontal positioning.
- Correct vertical positioning.
- Scale calculation.
- Rotation calculation.
- Coordinate conversion.
- Smoothing behavior.
- Safe handling of missing landmarks.

### 3D Rendering

Verify:
- Model loading.
- Model loading failure.
- Product switching.
- Transform updates.
- Resource disposal.

Use manual browser testing for visual rendering behavior that is difficult to test automatically.

## 7. End-to-End Testing

Use Playwright to test major user journeys.

### Shopping Journey

1. Open homepage.
2. Navigate to products.
3. Open a product.
4. Select a variant.
5. Add product to cart.
6. Open cart.
7. Update quantity.
8. Remove product.

### AR Journey

1. Open a compatible product.
2. Navigate to Virtual Try-On.
3. Start camera.
4. Verify camera initialization.
5. Verify pose tracking state.
6. Verify garment rendering.
7. Switch product.
8. Capture a snapshot.
9. Stop camera.
10. Verify cleanup.

Mock camera access for repeatable automated tests.

Perform separate manual tests using a real camera.

## 8. Performance Testing

Measure:
- Homepage load performance.
- Product page performance.
- 3D model loading time.
- Camera initialization time.
- Pose processing duration.
- Rendering frame rate.
- Memory usage during a long fitting-room session.

Test on:
- Desktop.
- Mid-range laptop.
- Mobile device where supported.

Do not claim a frame-rate target has been achieved without measurement.

## 9. Accessibility Testing

Verify:
- Keyboard navigation.
- Visible focus indicators.
- Accessible buttons.
- Form labels.
- Meaningful alternative text.
- Sufficient color contrast.
- Clear status messages.

## 10. Required Quality Checks

Before completing a feature, run the relevant checks:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Run Playwright tests when the relevant user flows are implemented.

Use the actual scripts configured in `package.json`.

## 11. Definition of Done

A feature is complete only when:

- Requirements are satisfied.
- Implementation follows the architecture.
- Loading and error states exist.
- Relevant tests pass.
- TypeScript has no relevant errors.
- No known resource leaks remain.
- Documentation is updated.
- Limitations are communicated honestly.
