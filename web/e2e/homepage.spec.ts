import { expect, test } from "@playwright/test";
import { expectNoSidewaysOverflow } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

const SLUGS = ["top-talent", "top-project", "top-project-leader", "best-manager", "signature-2025-creator", "mvp"];

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!);
});

test("after the event time the countdown reads zero and hides Coming soon", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("countdown-days")).toHaveText("00");
  await expect(page.getByTestId("countdown-hours")).toHaveText("00");
  await expect(page.getByTestId("countdown-minutes")).toHaveText("00");
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(0);
});

test("before the event time the countdown shows the time left", async ({ page }) => {
  await page.clock.install({ time: new Date("2025-12-25T16:27:30+07:00") });
  await page.goto("/");
  await expect(page.getByTestId("countdown-days")).toHaveText("01");
  await expect(page.getByTestId("countdown-hours")).toHaveText("02");
  await expect(page.getByTestId("countdown-minutes")).toHaveText("02");
  await expect(page.getByText("Coming soon", { exact: true })).toBeVisible();
});

test("hero shows the event facts and both calls to action", async ({ page }) => {
  await page.goto("/");
  const hero = page.getByRole("region", { name: "ROOT FURTHER" }).first();
  await expect(hero).toContainText("26/12/2025");
  await expect(hero).toContainText("Âu Cơ Art Center");
  await expect(hero).toContainText("Tường thuật trực tiếp qua sóng Livestream");

  await hero.getByRole("button", { name: "ABOUT KUDOS" }).click();
  await expect(page.getByRole("status")).toHaveText("Sắp ra mắt");

  await hero.getByRole("link", { name: "ABOUT AWARDS" }).click();
  await expect(page).toHaveURL(/\/awards$/);
});

test("the theme story is shown with its quote", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("“A tree with deep roots fears no storm”")).toBeVisible();
  await expect(page.getByText(/^Đứng trước bối cảnh thay đổi như vũ bão/)).toBeVisible();
});

test("six award cards each lead to their section of the awards page", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("region", { name: "Hệ thống giải thưởng" }).getByRole("article");
  await expect(cards).toHaveCount(6);
  await expect(cards.getByRole("heading")).toHaveText([
    "Top Talent",
    "Top Project",
    "Top Project Leader",
    "Best Manager",
    "Signature 2025 - Creator",
    "MVP (Most Valuable Person)",
  ]);
  for (const [index, slug] of SLUGS.entries()) {
    await expect(cards.nth(index).getByRole("link", { name: /Chi tiết/ })).toHaveAttribute("href", `/awards#${slug}`);
  }

  await cards.nth(5).getByRole("link", { name: /Chi tiết/ }).click();
  await expect(page).toHaveURL(/\/awards#mvp$/);
  await expect(page.locator("#mvp")).toBeInViewport();
});

test("the floating button opens two quick actions and closes again", async ({ page }) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Mở menu thao tác nhanh" });
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.click();

  const rules = page.getByRole("button", { name: "Thể lệ" });
  await expect(rules).toBeVisible();
  await expect(page.getByRole("button", { name: "Viết KUDOS" })).toBeVisible();

  await rules.click();
  await expect(page.getByRole("status")).toHaveText("Sắp ra mắt");

  await page.getByRole("button", { name: "Đóng" }).click();
  await expect(rules).toBeHidden();
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await expect(open).toBeFocused();

  await open.click();
  await expect(rules).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(rules).toBeHidden();
  await expect(open).toBeFocused();
});

test("award cards stack in one column on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const cards = page.getByRole("region", { name: "Hệ thống giải thưởng" }).getByRole("article");
  const first = (await cards.nth(0).boundingBox())!;
  const second = (await cards.nth(1).boundingBox())!;
  expect(second.x).toBe(first.x);
  expect(second.y).toBeGreaterThan(first.y + first.height - 1);
  await expectNoSidewaysOverflow(page);
});
