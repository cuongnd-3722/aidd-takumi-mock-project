import { expect, test } from "@playwright/test";
import { signInForE2e } from "./support/session-cookie";

test("a Sunner signs in, reads the awards in English, and signs out", async ({ page, context, baseURL }) => {
  await page.goto("/awards");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "LOGIN With Google" })).toBeVisible();

  await signInForE2e(context, baseURL!);
  await page.goto("/login");
  await expect(page).toHaveURL(/\/$/);

  const cards = page.getByRole("region", { name: "Hệ thống giải thưởng" }).getByRole("article");
  await cards.nth(4).getByRole("link", { name: /Chi tiết/ }).click();
  await expect(page).toHaveURL(/\/awards#signature-2025-creator$/);
  const menu = page.getByRole("navigation", { name: "Hạng mục giải thưởng" });
  await expect(menu.getByRole("link", { name: "Signature 2025 Creator" })).toHaveAttribute("aria-current", "true");

  await page.getByRole("button", { name: "Chọn ngôn ngữ" }).click();
  await page.getByRole("menuitemradio", { name: "EN" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("SAA 2025 Award System");
  await expect(page.locator("#signature-2025-creator").getByTestId("award-value")).toHaveText(["5,000,000 VND", "8,000,000 VND"]);
  await expect(page).toHaveURL(/\/awards#signature-2025-creator$/);

  await page.getByRole("banner").getByRole("link", { name: "Sun* Annual Awards 2025" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("region", { name: "Award System" })).toBeVisible();

  await page.getByRole("button", { name: "Account" }).click();
  await page.getByRole("menuitem", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("main")).toContainText("Start your journey with SAA 2025.");
});
