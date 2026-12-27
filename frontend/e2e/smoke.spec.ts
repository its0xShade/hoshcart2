import { expect, test } from "@playwright/test";

test.describe("HooshCard smoke flows", () => {
  test("home page loads and displays brand", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/هوش کارت/);
    await expect(page.locator("main")).toBeVisible();
  });

  test("products, status, and compare pages are reachable", async ({ page }) => {
    for (const path of ["/products", "/status", "/compare", "/deals", "/blog"]) {
      const response = await page.goto(path);
      expect(response?.status(), `Expected 200 on ${path}`).toBeLessThan(400);
    }
  });

  test("login page renders email and password fields", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});
