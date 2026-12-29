import { expect, test, type Page } from "@playwright/test";
import { boxesDb } from "./support/boxes-db";
import { kudosApi } from "./support/kudos-api";
import { whenInteractive } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

const NAMES =
  /^(STAY GOLD|FLOW TO HORIZON|TOUCH OF LIGHT|BEYOND THE BOUNDARY|REVIVAL|ROOT FURTHER)$/;

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context, baseURL, page }) => {
  await signInForE2e(context, baseURL!, "boxes");
  await page.emulateMedia({ reducedMotion: "reduce" });
});

const statOf = (page: Page, label: string) =>
  page
    .getByRole("complementary", { name: "Thống kê của bạn" })
    .locator("dl > div", { hasText: label })
    .locator("dd");

async function openDialog(page: Page, path = "/kudos") {
  await page.goto(path);
  const trigger = page
    .getByRole("complementary", { name: "Thống kê của bạn" })
    .getByRole("button", { name: "Mở Secret Box" });
  await whenInteractive(trigger);
  await trigger.click();
  const dialog = page.getByRole("dialog", {
    name: "KHÁM PHÁ SECRET BOX CỦA BẠN",
  });
  await expect(dialog).toBeVisible();
  return dialog;
}

test("with no box the button is disabled on the board and on my profile", async ({
  page,
  request,
}) => {
  const stats = await kudosApi(request).stats("boxes");
  expect(stats.boxes_unopened).toBe(0);
  for (const path of ["/kudos", "/profile"]) {
    await page.goto(path);
    await expect(
      page
        .getByRole("complementary", { name: "Thống kê của bạn" })
        .getByRole("button", { name: "Mở Secret Box" }),
    ).toBeDisabled();
  }
  const response = await kudosApi(request).openBox("boxes");
  expect(response.ok()).toBe(false);
  expect(await response.text()).toContain("NO_SECRET_BOX");
});

test("opening one of two boxes shows an icon, drops the counter to 1 and lights the icon on my profile", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const db = boxesDb();
  const me = await api.profile("boxes");
  await db.give(me.id, 2);

  const dialog = await openDialog(page);
  await expect(dialog.getByTestId("box-count")).toHaveText("02");
  await expect(dialog.getByText("Click vào box để mở")).toBeVisible();
  await dialog.getByRole("button", { name: "Mở Secret Box" }).click();
  await expect(dialog.getByTestId("box-status")).toContainText(
    "Mở Secret Box thành công",
  );
  const badge = dialog.getByTestId("box-badge");
  await expect(badge).toHaveText(NAMES);
  const name = (await badge.textContent())!;
  await expect(dialog.getByTestId("box-count")).toHaveText("01");

  const stats = await api.stats("boxes");
  expect(stats.boxes_unopened).toBe(1);
  expect(stats.boxes_opened).toBe(1);
  expect(await db.owned(me.id)).toHaveLength(1);

  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(dialog).toBeHidden();
  await expect(statOf(page, "Số Secret Box chưa mở:")).toHaveText("1");
  await expect(statOf(page, "Số Secret Box bạn đã mở:")).toHaveText("1");

  await page.goto("/profile");
  const lit = page
    .getByRole("list", { name: "Bộ sưu tập icon của tôi" })
    .locator('li[data-owned="true"]');
  await expect(lit).toHaveCount(1);
  await expect(lit).toHaveText(name);
});

test("a double click opens only one box", async ({ page, request }) => {
  const api = kudosApi(request);
  const db = boxesDb();
  const me = await api.profile("boxes");
  await db.give(me.id, 2);
  const before = await api.stats("boxes");
  expect(before.boxes_unopened).toBe(3);

  const dialog = await openDialog(page, "/profile");
  await dialog.getByRole("button", { name: "Mở Secret Box" }).dblclick();
  await expect(dialog.getByTestId("box-status")).toContainText(
    "Mở Secret Box thành công",
  );
  await expect(dialog.getByTestId("box-count")).toHaveText("02");
  await page.waitForTimeout(500);
  expect((await api.stats("boxes")).boxes_unopened).toBe(2);
});

test("many requests at once never open more boxes than there are, and each box gives one icon", async ({
  request,
}) => {
  const api = kudosApi(request);
  const db = boxesDb();
  const me = await api.profile("boxes");
  const before = await api.stats("boxes");
  const responses = await Promise.all(
    Array.from({ length: 8 }, () => api.openBox("boxes")),
  );
  expect(responses.filter((response) => response.ok())).toHaveLength(
    before.boxes_unopened,
  );
  const after = await api.stats("boxes");
  expect(after.boxes_unopened).toBe(0);
  expect(after.boxes_opened).toBe(before.boxes_opened + before.boxes_unopened);
  expect(await db.owned(me.id)).toHaveLength(after.boxes_opened);
});

test("a request that is thrown away cannot re-roll the icon", async ({
  request,
}) => {
  const api = kudosApi(request);
  const db = boxesDb();
  const me = await api.profile("boxes");
  await db.give(me.id, 1);
  const inside = await db.nextBadge(me.id);
  const wanted = db.ALL.find((slug) => slug !== inside)!;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const refused = await api.openBoxOnlyIf("boxes", `badge=eq.${wanted}`);
    expect(refused.ok()).toBe(false);
  }
  expect(await db.nextBadge(me.id)).toBe(inside);
  const opened = await api.openBox("boxes");
  expect(opened.ok()).toBe(true);
  expect(((await opened.json()) as { badge: string }[])[0].badge).toBe(inside);
});

test("two boxes opened at the same moment still earn the gift, once", async ({
  request,
}) => {
  const api = kudosApi(request);
  const db = boxesDb();
  const me = await api.profile("boxes");
  const last = ["revival", "root-further"];
  for (let round = 0; round < 3; round += 1) {
    await db.reset(me.id);
    await db.giveOpened(
      me.id,
      db.ALL.filter((slug) => !last.includes(slug)),
    );
    for (const slug of last) {
      await db.giveBox(me.id, slug);
    }
    const responses = await Promise.all([
      api.openBox("boxes"),
      api.openBox("boxes"),
    ]);
    expect(responses.every((response) => response.ok())).toBe(true);
    expect(await db.gifts(me.id)).toBe(1);
  }
});

test("a box already used elsewhere is reported, and the page catches up", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const db = boxesDb();
  const me = await api.profile("boxes");
  await db.reset(me.id);
  await db.give(me.id, 1);
  const dialog = await openDialog(page);
  expect((await api.openBox("boxes")).ok()).toBe(true);
  await dialog.getByRole("button", { name: "Mở Secret Box" }).click();
  await expect(dialog.getByTestId("box-status")).toContainText(
    "Bạn không còn Secret Box nào để mở.",
  );
  await expect(dialog.getByTestId("box-count")).toHaveText("00");
  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(
    page
      .getByRole("complementary", { name: "Thống kê của bạn" })
      .getByRole("button", { name: "Mở Secret Box" }),
  ).toBeDisabled();
});

test("the sixth different icon earns one gift, shown in the dialog, on the board and on the profile", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const api = kudosApi(request);
  const db = boxesDb();
  const me = await api.profile("boxes");
  const missing = "root-further";
  await db.reset(me.id);
  await db.giveOpened(
    me.id,
    db.ALL.filter((slug) => slug !== missing),
  );
  expect(await db.gifts(me.id)).toBe(0);
  await db.giveBox(me.id, missing);
  await db.give(me.id, 1);

  const dialog = await openDialog(page);
  await dialog.getByRole("button", { name: "Mở Secret Box" }).click();
  await expect(dialog.getByTestId("box-status")).toContainText(
    "Bạn đã sưu tập đủ 6 icon!",
  );
  expect(await db.gifts(me.id)).toBe(1);

  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(dialog).toBeHidden();
  await page
    .getByRole("complementary", { name: "Thống kê của bạn" })
    .getByRole("button", { name: "Mở Secret Box" })
    .click();
  const gift = dialog.getByRole("button", { name: "Nhận quà" });
  await expect(gift).toBeVisible();
  await gift.click();
  const prize = page.getByRole("dialog", {
    name: "Chúc mừng bạn đã nhận được phần quà từ BTC SAA 2025",
  });
  await expect(prize).toBeVisible();
  await prize.getByRole("button", { name: "Mở hộp quà" }).click();
  await expect(prize.getByTestId("box-status")).toContainText(
    "Quà bí ẩn từ BTC",
  );
  await prize.getByRole("button", { name: "Đóng" }).click();

  expect((await api.openBox("boxes")).ok()).toBe(true);
  expect(await db.gifts(me.id)).toBe(1);

  await page.goto("/profile");
  await expect(
    page
      .getByRole("list", { name: "Bộ sưu tập icon của tôi" })
      .locator('li[data-owned="true"]'),
  ).toHaveCount(6);

  const other = await browser.newContext();
  await signInForE2e(other, baseURL!, "shared");
  const theirs = await other.newPage();
  await theirs.goto(`/profile/${me.id}`);
  await expect(
    theirs
      .getByRole("list", { name: `Bộ sưu tập icon của ${me.name}` })
      .locator('li[data-owned="true"]'),
  ).toHaveCount(6);
  await theirs.goto("/kudos");
  const winners = theirs.getByRole("region", {
    name: "10 SUNNER NHẬN QUÀ MỚI NHẤT",
  });
  await expect(
    winners.getByRole("listitem").filter({ hasText: me.name }),
  ).toContainText("Nhận được quà bí ẩn từ BTC");
  await expect(winners.getByRole("link", { name: me.name })).toHaveAttribute(
    "href",
    `/profile/${me.id}`,
  );
  await other.close();
});
