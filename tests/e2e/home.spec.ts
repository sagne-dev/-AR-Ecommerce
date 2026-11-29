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
  });
});
