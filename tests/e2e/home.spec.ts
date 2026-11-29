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

  test("Virtual Try-On page supports garment switching and handles missing camera gracefully", async ({
    page,
  }) => {
    await page.goto("/try-on");
    await expect(
      page.getByRole("button", { name: "Start Camera" }),
    ).toBeVisible();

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
});
