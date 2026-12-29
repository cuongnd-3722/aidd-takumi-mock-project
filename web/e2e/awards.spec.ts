import { expect, test } from "@playwright/test";
import { expectNoSidewaysOverflow } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

const SLUGS = ["top-talent", "top-project", "top-project-leader", "best-manager", "signature-2025-creator", "mvp"];

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!);
});

test("the page lists six awards with their figures", async ({ page }) => {
  await page.goto("/awards");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hệ thống giải thưởng SAA 2025");
  for (const slug of SLUGS) {
    await expect(page.locator(`section#${slug}`)).toHaveCount(1);
  }

  const topTalent = page.locator("#top-talent");
  await expect(topTalent.getByRole("heading")).toHaveText("Top Talent");
  await expect(topTalent).toContainText("Số lượng giải thưởng:");
  await expect(topTalent.getByTestId("award-quantity")).toHaveText("10");
  await expect(topTalent.getByTestId("award-unit")).toHaveText("Cá nhân");
  await expect(topTalent.getByTestId("award-value")).toHaveText(["7.000.000 VNĐ"]);
  await expect(topTalent).toContainText("cho mỗi giải thưởng");
});

test("Signature shows two prize values separated by Hoặc", async ({ page }) => {
  await page.goto("/awards");
  const signature = page.locator("#signature-2025-creator");
  await expect(signature.getByTestId("award-value")).toHaveText(["5.000.000 VNĐ", "8.000.000 VNĐ"]);
  await expect(signature).toContainText("cho giải cá nhân");
  await expect(signature).toContainText("Hoặc");
  await expect(signature).toContainText("cho giải tập thể");
  await expect(signature.getByTestId("award-unit")).toHaveText("Cá nhân hoặc tập thể");
});

test("the category menu starts on Top Talent and follows a click", async ({ page }) => {
  await page.goto("/awards");
  const menu = page.getByRole("navigation", { name: "Hạng mục giải thưởng" });
  await expect(menu.getByRole("link")).toHaveCount(6);
  await expect(menu.getByRole("link", { name: "Top Talent" })).toHaveAttribute("aria-current", "true");

  await menu.getByRole("link", { name: "Best Manager" }).click();
  await expect(page).toHaveURL(/\/awards#best-manager$/);
  await expect(menu.getByRole("link", { name: "Best Manager" })).toHaveAttribute("aria-current", "true");
  await expect(menu.getByRole("link", { name: "Top Talent" })).not.toHaveAttribute("aria-current", "true");
  await expect(page.locator("#best-manager").getByRole("heading")).toBeInViewport();
});

test("opening the page with a hash lands on that award", async ({ page }) => {
  await page.goto("/awards#mvp");
  const menu = page.getByRole("navigation", { name: "Hạng mục giải thưởng" });
  await expect(menu.getByRole("link", { name: "MVP" })).toHaveAttribute("aria-current", "true");
  await expect(page.locator("#mvp").getByRole("heading")).toBeInViewport();
});

test("scrolling to another award moves the active menu item", async ({ page }) => {
  await page.goto("/awards");
  await page.locator("#top-project-leader").getByRole("heading").scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  const menu = page.getByRole("navigation", { name: "Hạng mục giải thưởng" });
  await expect(menu.getByRole("link", { name: "Top Project Leader" })).toHaveAttribute("aria-current", "true");
});

test("the awards page is readable on a phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/awards");
  await expect(page.locator("#top-talent").getByRole("heading")).toBeVisible();
  await expectNoSidewaysOverflow(page);
});

test("scrolling back to the top returns the menu to Top Talent", async ({ page }) => {
  await page.goto("/awards#mvp");
  const menu = page.getByRole("navigation", { name: "Hạng mục giải thưởng" });
  await expect(menu.getByRole("link", { name: "MVP" })).toHaveAttribute("aria-current", "true");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(menu.getByRole("link", { name: "Top Talent" })).toHaveAttribute("aria-current", "true");
});

test("jumping straight to the bottom or the top keeps the menu in step", async ({ page }) => {
  await page.goto("/awards");
  const menu = page.getByRole("navigation", { name: "Hạng mục giải thưởng" });
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await expect(menu.getByRole("link", { name: "MVP" })).toHaveAttribute("aria-current", "true");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(menu.getByRole("link", { name: "Top Talent" })).toHaveAttribute("aria-current", "true");
});

test("the category menu can be driven from the keyboard", async ({ page }) => {
  await page.goto("/awards");
  const menu = page.getByRole("navigation", { name: "Hạng mục giải thưởng" });
  await menu.getByRole("link", { name: "Top Project", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/awards#top-project$/);
  await expect(menu.getByRole("link", { name: "Top Project", exact: true })).toHaveAttribute("aria-current", "true");
});
