import { expect, test } from "@playwright/test";

test.describe("Storefront navigation and catalog", () => {
  test("homepage renders hero, categories, featured products, and Try-On nav", async ({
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
    await expect(
      page.getByRole("link", { name: "Virtual Try-On" }),
    ).toBeVisible();

    await page.getByRole("link", { name: /Shop New Arrivals/i }).click();
    await expect(page).toHaveURL(/\/products/);
  });

  test("catalog filters by category and search, and navigates to PDP & Try-On", async ({
    page,
  }) => {
    await page.goto("/products");
    await expect(page.getByPlaceholder("Search...")).toBeVisible();

    await page.getByRole("tab", { name: "Jackets" }).click();
    await expect(page.getByText("Cargo Jacket")).toBeVisible();

    await page.getByRole("tab", { name: "All" }).click();
    await page.getByPlaceholder("Search...").fill("Solene");
    await page.getByRole("link", { name: "Solene Blazer" }).first().click();

    await expect(page).toHaveURL(/\/products\/solene-blazer/);
    await expect(
      page.getByRole("heading", { name: "Solene Blazer" }),
    ).toBeVisible();

    await page.getByRole("radio", { name: "M" }).click();
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(
      page.getByRole("button", { name: /Added \(M/i }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Try It On" }).click();
    await expect(page).toHaveURL(/\/try-on\?product=solene-blazer/);
    await expect(
      page.getByRole("heading", { name: "Virtual Fitting Room" }),
    ).toBeVisible();
  });

  test("Virtual Try-On page supports garment switching, telemetry HUD, and handles missing camera gracefully", async ({
    page,
  }) => {
    await page.goto("/try-on");
    await expect(
      page.getByRole("button", { name: "Start Camera" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Show Telemetry" }).click();
    await expect(page.getByTestId("ar-telemetry-hud")).toBeVisible();

    await page.getByRole("tab", { name: "Jackets" }).click();
    await page.getByRole("button", { name: "Next garment" }).click();
    await expect(page.getByText("Selected Garment")).toBeVisible();

    await page.getByRole("button", { name: "Start Camera" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
  });

  test("Virtual Try-On renders cleanly on mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/try-on");
    await expect(
      page.getByRole("heading", { name: "Virtual Fitting Room" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Start Camera" }),
    ).toBeVisible();
  });

  test("shopping cart supports empty state, adding variants, updating quantities, and removing items", async ({
    page,
  }) => {
    await page.goto("/cart");
    await expect(page.getByText("Your shopping bag is empty")).toBeVisible();

    await page.goto("/products/solene-blazer");
    await page.getByRole("radio", { name: "M" }).click();
    await page.getByRole("button", { name: "Add to Cart" }).click();

    await expect(page.getByTestId("header-cart-count")).toHaveText("1");
    await page.getByRole("link", { name: "View Bag" }).click();

    await expect(page).toHaveURL(/\/cart/);
    await expect(page.getByText("Solene Blazer")).toBeVisible();

    await page
      .getByRole("button", { name: /Increase quantity of Solene Blazer/i })
      .click();
    await expect(page.getByTestId("header-cart-count")).toHaveText("2");
    await expect(page.getByText("$398.00 USD").first()).toBeVisible();

    await page
      .getByRole("button", { name: /Decrease quantity of Solene Blazer/i })
      .click();
    await expect(page.getByTestId("header-cart-count")).toHaveText("1");

    await page
      .getByRole("button", { name: /Remove Solene Blazer/i })
      .click();
    await expect(page.getByText("Your shopping bag is empty")).toBeVisible();
  });

  test("favorites persist across pages and can be viewed and removed on /favorites", async ({
    page,
  }) => {
    await page.goto("/products");
    await page
      .getByRole("button", { name: /Add Solene Blazer to wishlist/i })
      .click();

    await expect(page.getByTestId("header-favorites-count")).toHaveText("1");
    await page.getByRole("link", { name: /Saved items/i }).click();

    await expect(page).toHaveURL(/\/favorites/);
    await expect(page.getByText("Solene Blazer")).toBeVisible();

    await page
      .getByRole("button", { name: /Remove Solene Blazer from wishlist/i })
      .click();
    await expect(page.getByTestId("header-favorites-count")).toHaveText("0");
    await expect(page.getByText("No saved items yet")).toBeVisible();
  });

  test("mock checkout validates shipping fields and handles database-offline state honestly", async ({
    page,
  }) => {
    await page.goto("/checkout");
    await expect(page.getByText("Your shopping bag is empty")).toBeVisible();

    await page.goto("/products/solene-blazer");
    await page.getByRole("radio", { name: "M" }).click();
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

  test("Virtual Try-On switches between Live Body AR, In Space (3D Preview), and AI Photo Try-On", async ({
    page,
  }) => {
    await page.goto("/try-on");
    await expect(
      page.getByRole("tab", { name: "Live Body AR" }),
    ).toHaveAttribute("aria-selected", "true");

    await page.getByRole("tab", { name: "In Space (3D Preview)" }).click();
    await expect(
      page.getByText(/3D In-Space Preview/i),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reset View" }),
    ).toBeVisible();

    await page.getByRole("tab", { name: "AI Photo Try-On" }).click();
    await expect(
      page.getByRole("button", { name: "Generate AI Try-On" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Generate AI Try-On" }).click();
    await expect(
      page.getByText(/Please upload a photo first/i),
    ).toBeVisible();
  });
});
