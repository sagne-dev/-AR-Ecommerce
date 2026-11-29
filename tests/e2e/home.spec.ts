import { expect, test } from "@playwright/test";

test("homepage renders environment readiness page", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Development Environment Ready" }),
  ).toBeVisible();
});
