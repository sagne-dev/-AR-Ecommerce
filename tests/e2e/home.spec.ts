import { expect, test } from "@playwright/test";

test.describe("Storefront navigation and catalog", () => {
  test("homepage renders hero, categories, and featured products", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Refined Essentials for Modern Living/i,
      }),
    ).toBeVisible();
    await expect(page.getByText("Shop by Category")).toBeVisible();
    await expect(page.getByText("Featured Pieces")).toBeVisible();

    await page.getByRole("link", { name: /Shop New Arrivals/i }).click();
    await expect(page).toHaveURL(/\/products/);
  });

  test("catalog filters by category and search, and opens PDP", async ({
    page,
  }) => {
    await page.goto("/products");
    await expect(page.getByPlaceholder("Search...")).toBeVisible();

    await page.getByRole("tab", { name: "Smartphones" }).click();
    await expect(
      page.getByText("Apple iPhone 16 Pro", { exact: true }),
    ).toBeVisible();

    await page.getByRole("tab", { name: "All" }).click();
    await page.getByPlaceholder("Search...").fill("Dream Blazer");
    await page
      .getByRole("link", { name: "Everlane The Dream Blazer" })
      .first()
      .click();

    await expect(page).toHaveURL(/\/products\/everlane-dream-blazer/);
    await expect(
      page.getByRole("heading", { name: "Everlane The Dream Blazer" }),
    ).toBeVisible();

    await page.getByRole("radio", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(
      page.getByRole("button", { name: /Added \(M/i }),
    ).toBeVisible();
  });

  test("shopping cart supports empty state, adding variants, updating quantities, and removing items", async ({
    page,
  }) => {
    await page.goto("/cart");
    await expect(page.getByText("Your shopping bag is empty")).toBeVisible();

    await page.goto("/products/everlane-dream-blazer");
    await page.getByRole("radio", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to Cart" }).click();

    await expect(page.getByTestId("header-cart-count")).toHaveText("1");
    await page.getByRole("link", { name: "View Bag" }).click();

    await expect(page).toHaveURL(/\/cart/);
    await expect(page.getByText("Everlane The Dream Blazer")).toBeVisible();

    await page
      .getByRole("button", {
        name: /Increase quantity of Everlane The Dream Blazer/i,
      })
      .click();
    await expect(page.getByTestId("header-cart-count")).toHaveText("2");
    await expect(page.getByText("ETB 54,264.00").first()).toBeVisible();

    await page
      .getByRole("button", {
        name: /Decrease quantity of Everlane The Dream Blazer/i,
      })
      .click();
    await expect(page.getByTestId("header-cart-count")).toHaveText("1");

    await page
      .getByRole("button", { name: /Remove Everlane The Dream Blazer/i })
      .click();
    await expect(page.getByText("Your shopping bag is empty")).toBeVisible();
  });

  test("favorites persist across pages and can be viewed and removed on /favorites", async ({
    page,
  }) => {
    await page.goto("/products");
    await page
      .getByRole("button", {
        name: /Add Everlane The Dream Blazer to wishlist/i,
      })
      .click();

    await expect(page.getByTestId("header-favorites-count")).toHaveText("1");
    await page.getByRole("link", { name: /Saved items/i }).click();

    await expect(page).toHaveURL(/\/favorites/);
    await expect(page.getByText("Everlane The Dream Blazer")).toBeVisible();

    await page
      .getByRole("button", {
        name: /Remove Everlane The Dream Blazer from wishlist/i,
      })
      .click();
    await expect(page.getByTestId("header-favorites-count")).toHaveText("0");
    await expect(page.getByText("No saved items yet")).toBeVisible();
  });

  test("mock checkout validates shipping fields and handles database-offline state honestly", async ({
    page,
  }) => {
    await page.goto("/checkout");
    await expect(page.getByText("Your shopping bag is empty")).toBeVisible();

    await page.goto("/products/everlane-dream-blazer");
    await page.getByRole("radio", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await page.getByRole("link", { name: "View Bag" }).click();

    await page.getByRole("link", { name: "Proceed to Mock Checkout" }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByText(/Mock Checkout Notice:/i)).toBeVisible();

    await page.getByRole("button", { name: "Place Mock Order" }).click();
    await expect(
      page.getByText("Full name must be at least 2 characters."),
    ).toBeVisible();

    await page.getByLabel("Full Name").fill("Alex Mercer");
    await page.getByLabel("Email Address").fill("alex@example.com");
    await page.getByLabel("Street Address").fill("123 Atelier Way");
    await page.getByLabel("City").fill("San Francisco");
    await page.getByLabel("Postal Code").fill("94107");
    await page.getByRole("button", { name: "Place Mock Order" }).click();

    await expect(
      page.getByText(
        /PostgreSQL is not connected in this environment|Mock Order Recorded/i,
      ),
    ).toBeVisible();
  });

  test("floating Virtual Try-On widget persists across navigation and preserves original photo", async ({
    page,
  }) => {
    const receivedCustomerPhotos: string[] = [];
    const tinyPngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

    await page.route("**/api/try-on", async (route) => {
      const body = route.request().postDataJSON() as {
        productSlug: string;
        customerImageDataUrl: string;
      };
      receivedCustomerPhotos.push(body.customerImageDataUrl);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            model: "gemini-3.1-flash-image",
            productSlug: body.productSlug,
            productName:
              body.productSlug === "everlane-dream-blazer"
                ? "Everlane The Dream Blazer"
                : "Everlane Utility Cotton Jacket",
            generatedImageDataUrl: `data:image/png;base64,${tinyPngBase64}`,
            caption: null,
          },
        }),
      });
    });

    await page.goto("/");
    await page.getByTestId("floating-tryon-launcher").click();
    await expect(page.getByTestId("floating-tryon-widget")).toBeVisible();

    await page.getByLabel("Upload customer photo").setInputFiles({
      name: "customer.png",
      mimeType: "image/png",
      buffer: Buffer.from(tinyPngBase64, "base64"),
    });

    await page.getByRole("button", { name: "Use This Photo" }).click();

    // Navigate to /products and verify widget remains open with saved photo
    await page.getByRole("link", { name: "Shop", exact: true }).click();
    await expect(page).toHaveURL(/\/products/);
    await expect(page.getByTestId("floating-tryon-widget")).toBeVisible();

    // Trigger Try On for Everlane The Dream Blazer
    const blazerCard = page
      .locator("article")
      .filter({ hasText: "Everlane The Dream Blazer" })
      .first();
    await blazerCard.getByRole("button", { name: "Try On" }).click();
    await expect(
      page.getByAltText("Virtual try-on preview wearing Everlane The Dream Blazer"),
    ).toBeVisible();

    // Reset returns to original photo
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(
      page.getByAltText("Your original saved photo"),
    ).toBeVisible();

    // Navigate to Everlane Utility Cotton Jacket PDP and trigger Try On again
    await page.goto("/products/everlane-utility-cotton-jacket");
    await page.getByRole("button", { name: "Try On" }).click();
    await expect(
      page.getByAltText(
        "Virtual try-on preview wearing Everlane Utility Cotton Jacket",
      ),
    ).toBeVisible();

    // Both API calls must have used the exact same original customer photo
    expect(receivedCustomerPhotos).toHaveLength(2);
    expect(receivedCustomerPhotos[0]).toBe(receivedCustomerPhotos[1]);

    // Clear removes session data
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await expect(page.getByTestId("floating-tryon-launcher")).toBeVisible();
  });

  test("gates Virtual Try-On to wearable Clothing products and protects /admin routes", async ({
    page,
    request,
  }) => {
    await page.goto("/products/apple-iphone-16-pro");
    await expect(
      page.getByRole("heading", { name: "Apple iPhone 16 Pro" }),
    ).toBeVisible();
    await expect(
      page.getByText("Virtual Try-On is available for wearable Clothing items only."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Try On" })).toHaveCount(0);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(
      page.getByRole("heading", { name: "Admin Sign In" }),
    ).toBeVisible();

    const apiRes = await request.get("/api/admin/products");
    expect(apiRes.status()).toBe(401);
  });
});
