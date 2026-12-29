import { expect, test } from "@playwright/test";

test("login route renders its main region", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByTestId("login-page")).toBeAttached();
});
