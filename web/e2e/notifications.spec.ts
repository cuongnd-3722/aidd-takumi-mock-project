import { expect, test, type Page } from "@playwright/test";
import { boxesDb } from "./support/boxes-db";
import { kudosApi } from "./support/kudos-api";
import { whenInteractive } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!, "notify");
});

const bell = (page: Page) =>
  page.getByRole("banner").getByRole("button", { name: "Thông báo" });
const badge = (page: Page) => page.getByTestId("bell-count");
const panel = (page: Page) => page.getByRole("dialog", { name: "Thông báo" });
const wake = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

async function openPanel(page: Page) {
  await whenInteractive(bell(page));
  await bell(page).click();
  await expect(panel(page)).toBeVisible();
  return panel(page);
}

test("with nothing new the bell has no badge and the page says so", async ({
  page,
}) => {
  await page.goto("/notifications");
  await expect(
    page.getByRole("heading", { level: 1, name: "Thông báo" }),
  ).toBeVisible();
  await expect(page.getByText("Chưa có thông báo nào")).toBeVisible();
  await expect(badge(page)).toHaveCount(0);
  const opened = await openPanel(page);
  await expect(opened.getByText("Chưa có thông báo nào")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(bell(page)).toBeFocused();
  await openPanel(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(panel(page)).toBeHidden();
});

test("a kudo from a colleague reaches the bell without a reload, and reading it lowers the count", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await whenInteractive(bell(page));
  await expect(badge(page)).toHaveCount(0);
  await kudosApi(request).send("boxes", "notify");
  await wake(page);
  await expect(badge(page)).toHaveText("2");

  const opened = await openPanel(page);
  const kudo = opened.getByRole("listitem").filter({
    hasText: "Sunner E2E Vault vừa gửi đến bạn lời ghi nhận đầy yêu thương!",
  });
  await expect(kudo).toHaveAttribute("data-unread", "true");
  await expect(kudo).toContainText("Vừa xong");
  await expect(
    opened.getByRole("listitem").filter({
      hasText:
        "Bạn nhận được 1 lời nhắn gửi từ đồng nghiệp và thăng hạng New Hero!",
    }),
  ).toBeVisible();
  await expect(
    opened.getByRole("link", { name: "Xem tất cả" }),
  ).toHaveAttribute("href", "/notifications");

  await kudo.getByRole("button").click();
  await expect(kudo).toHaveAttribute("data-unread", "false");
  await expect(badge(page)).toHaveText("1");
});

test("mark all read clears every dot and the badge", async ({ page }) => {
  await page.goto("/notifications");
  const list = page.getByRole("main").getByRole("list", { name: "Thông báo" });
  await expect(list.locator('li[data-unread="true"]')).toHaveCount(1);
  await page.getByRole("button", { name: "Đánh dấu đọc tất cả" }).click();
  await expect(list.locator('li[data-unread="true"]')).toHaveCount(0);
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(badge(page)).toHaveCount(0);
  await page.reload();
  await expect(list.locator('li[data-unread="true"]')).toHaveCount(0);
});

test("an anonymous kudo is announced under its nickname only", async ({
  page,
  request,
}) => {
  await kudosApi(request).send("boxes", "notify", { nickname: "Người Bí Ẩn" });
  await page.goto("/notifications");
  const list = page.getByRole("main").getByRole("list", { name: "Thông báo" });
  const first = list.getByRole("listitem").first();
  await expect(first).toContainText(
    "Sunner Người Bí Ẩn vừa gửi đến bạn lời ghi nhận đầy yêu thương!",
  );
  await expect(first).not.toContainText("E2E Vault");
});

test("a heart on my kudo and a hidden kudo are announced; the hidden one links to the standards and names nobody", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const mine = await api.send("notify", "boxes");
  await api.heart("boxes", mine.id);
  await api.setStatus(mine.id, "spam");
  await page.goto("/notifications");
  const list = page.getByRole("main").getByRole("list", { name: "Thông báo" });
  await expect(
    list.getByRole("listitem").filter({
      hasText:
        "Wow! Lời nhắn gửi của bạn cho Sunner E2E Vault vừa nhận thêm lượt tim!",
    }),
  ).toBeVisible();
  const hidden = list
    .getByRole("listitem")
    .filter({ hasText: "Tiếc quá! Bạn có một lời nhắn bị tạm ẩn" });
  await expect(
    hidden.getByRole("link", { name: "Tiêu chuẩn cộng đồng" }),
  ).toHaveAttribute("href", "/standards");
  await expect(hidden).not.toContainText("E2E Admin");
  await api.setStatus(mine.id, "public");
});

test("the Secret Box notice opens the box", async ({ page, request }) => {
  const me = await kudosApi(request).profile("notify");
  await boxesDb().give(me.id, 1);
  await page.goto("/kudos");
  const opened = await openPanel(page);
  await opened
    .getByRole("button", { name: /Bạn vừa nhận được lượt mở Secret Box mới/ })
    .click();
  const box = page.getByRole("dialog", { name: "KHÁM PHÁ SECRET BOX CỦA BẠN" });
  await expect(box).toBeVisible();
  await expect(box.getByTestId("box-count")).toHaveText("01");
  await expect(panel(page)).toBeHidden();
});

test("the page shows ten at a time and loads more on request", async ({
  page,
  request,
}) => {
  const me = await kudosApi(request).profile("notify");
  await boxesDb().give(me.id, 12);
  await page.goto("/notifications");
  const list = page.getByRole("main").getByRole("list", { name: "Thông báo" });
  await expect(list.getByRole("listitem")).toHaveCount(10);
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(18);
  await expect(page.getByRole("button", { name: "Xem thêm" })).toHaveCount(0);
  const opened = await openPanel(page);
  await expect(opened.getByRole("listitem")).toHaveCount(10);
});

test("nobody else can read my notifications through the API", async ({
  request,
}) => {
  const api = kudosApi(request);
  const me = await api.profile("notify");
  expect(
    (await api.notifications("notify", `user_id=eq.${me.id}`)).length,
  ).toBeGreaterThan(0);
  expect(await api.notifications("shared", `user_id=eq.${me.id}`)).toEqual([]);
  expect(await api.notifications("admin", `user_id=eq.${me.id}`)).toEqual([]);
});
