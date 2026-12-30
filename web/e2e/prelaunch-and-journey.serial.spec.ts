import { expect, test, type Page } from "@playwright/test";
import { boxesDb } from "./support/boxes-db";
import { kudosApi } from "./support/kudos-api";
import { expectNoSidewaysOverflow, whenInteractive } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

test.describe.configure({ mode: "serial" });

const fromNow = (ms: number) => new Date(Date.now() + ms).toISOString();
const HOUR = 3_600_000;

test.afterAll(async () => {
  await boxesDb().setOpensAt(null);
});

test.describe("prelaunch lock", () => {
  test("before the opening time a user lands on the countdown from every page", async ({
    page,
    context,
    baseURL,
  }) => {
    await boxesDb().setOpensAt(fromNow(26 * HOUR + 30 * 60_000));
    await signInForE2e(context, baseURL!, "shared");
    for (const path of [
      "/",
      "/kudos",
      "/awards",
      "/profile",
      "/standards",
      "/admin",
      "/login",
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/prelaunch$/);
    }
    await expect(
      page.getByRole("heading", { level: 1, name: "Sự kiện sẽ bắt đầu sau" }),
    ).toBeVisible();
    await expect(page.getByTestId("countdown-days")).toHaveText("01");
    await expect(page.getByTestId("countdown-hours")).toHaveText("02");
    await expect(page.getByTestId("countdown-minutes")).toHaveText(/^(29|30)$/);
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    for (const width of [768, 375]) {
      await page.setViewportSize({ width, height: 812 });
      await expectNoSidewaysOverflow(page);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(1);
    }
  });

  test("an admin is not locked out, and a signed-out visitor still signs in first", async ({
    page,
    context,
    baseURL,
    browser,
  }) => {
    await signInForE2e(context, baseURL!, "admin");
    await page.goto("/kudos");
    await expect(page).toHaveURL(/\/kudos$/);
    await expect(page.getByRole("banner")).toBeVisible();
    await page.goto("/prelaunch");
    await expect(page).toHaveURL(/\/$/);

    const anonymous = await browser.newContext();
    const visitor = await anonymous.newPage();
    await visitor.goto(`${baseURL}/prelaunch`);
    await expect(visitor).toHaveURL(/\/login$/);
    await anonymous.close();
  });

  test("the countdown moves to the homepage when it reaches zero", async ({
    page,
    context,
    baseURL,
  }) => {
    await boxesDb().setOpensAt(fromNow(10_000));
    await signInForE2e(context, baseURL!, "shared");
    await page.goto("/");
    await expect(page).toHaveURL(/\/prelaunch$/);
    await expect(page.getByTestId("countdown-minutes")).toHaveText("00");
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });
    await expect(page.getByRole("banner")).toBeVisible();
  });

  test("after the opening time the countdown page sends users to the homepage", async ({
    page,
    context,
    baseURL,
  }) => {
    await boxesDb().setOpensAt(fromNow(-60_000));
    await signInForE2e(context, baseURL!, "shared");
    await page.goto("/prelaunch");
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/kudos");
    await expect(page).toHaveURL(/\/kudos$/);
    await boxesDb().setOpensAt(null);
    await page.goto("/prelaunch");
    await expect(page).toHaveURL(/\/$/);
  });
});

const statOf = (page: Page, label: string) =>
  page
    .getByRole("complementary", { name: "Thống kê của bạn" })
    .locator("dl > div", { hasText: label })
    .locator("dd");

test("the whole journey: kudo, notification, hearts, Secret Box, icon, then spam", async ({
  page,
  context,
  baseURL,
  request,
}) => {
  const api = kudosApi(request);
  const db = boxesDb();
  await db.setOpensAt(null);
  const sender = await api.profile("boxes");
  await db.reset(sender.id);

  const before = {
    sender: await api.stats("boxes"),
    receiver: await api.stats("notify"),
  };
  const noticesBefore = await api.notifications(
    "notify",
    "type=eq.kudo_received",
  );
  const kudo = await api.send("boxes", "notify");
  const other = await api.send("boxes", "second");

  await signInForE2e(context, baseURL!, "notify");
  await page.goto("/notifications");
  await expect(
    page.getByRole("main").getByText("E2E Vault").first(),
  ).toBeVisible();
  expect((await api.stats("notify")).kudos_received).toBe(
    before.receiver.kudos_received + 1,
  );
  expect(
    await api.notifications("notify", "type=eq.kudo_received"),
  ).toHaveLength(noticesBefore.length + 1);
  expect(await api.feed(`id=eq.${kudo.id}`)).toHaveLength(1);

  for (const session of ["shared", "second", "admin", "notify"] as const) {
    await api.heart(session, kudo.id);
  }
  expect((await api.stats("boxes")).boxes_unopened).toBe(
    Math.floor((before.sender.heart_points + 4) / 5),
  );
  await api.heart("shared", other.id);
  const earned = Math.floor((before.sender.heart_points + 5) / 5);
  expect(earned).toBeGreaterThanOrEqual(1);
  const withBox = await api.stats("boxes");
  expect(withBox.boxes_unopened).toBe(earned);
  expect(withBox.heart_points).toBe(before.sender.heart_points + 5);

  await signInForE2e(context, baseURL!, "boxes");
  await page.goto("/kudos");
  const trigger = page
    .getByRole("complementary", { name: "Thống kê của bạn" })
    .getByRole("button", { name: "Mở Secret Box" });
  await whenInteractive(trigger);
  await trigger.click();
  const dialog = page.getByRole("dialog", {
    name: "KHÁM PHÁ SECRET BOX CỦA BẠN",
  });
  await dialog.getByRole("button", { name: "Mở Secret Box" }).click();
  await expect(dialog.getByTestId("box-status")).toContainText(
    "Mở Secret Box thành công",
  );
  const icon = (await dialog.getByTestId("box-badge").textContent())!;
  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(statOf(page, "Số Secret Box bạn đã mở:")).toHaveText("1");
  await page.goto("/profile");
  await expect(
    page
      .getByRole("list", { name: "Bộ sưu tập icon của tôi" })
      .locator('li[data-owned="true"]'),
  ).toHaveText(icon);

  await signInForE2e(context, baseURL!, "admin");
  await page.goto(`/admin/review?q=${encodeURIComponent(kudo.title)}`);
  const row = page.getByRole("row").filter({ hasText: kudo.title });
  await row.getByRole("button", { name: "Mark Spam" }).click();
  await page
    .getByRole("dialog", { name: "Mark Spam" })
    .getByRole("button", { name: "Mark Spam" })
    .click();
  await expect(row.getByTestId("status")).toHaveText("Spam");

  expect(await api.feed(`id=eq.${kudo.id}`)).toHaveLength(0);
  const after = {
    sender: await api.stats("boxes"),
    receiver: await api.stats("notify"),
  };
  expect(after.sender.kudos_sent).toBe(before.sender.kudos_sent + 1);
  expect(after.sender.heart_points).toBe(before.sender.heart_points + 1);
  expect(after.receiver.kudos_received).toBe(before.receiver.kudos_received);
  expect(after.sender.boxes_opened).toBe(1);

  await signInForE2e(context, baseURL!, "boxes");
  await page.goto("/kudos");
  await expect(page.getByRole("main").getByText(kudo.title)).toHaveCount(0);
  await expect(statOf(page, "Số tim bạn nhận được:")).toHaveText(
    String(after.sender.heart_points),
  );
});

test("a locked user can still log out from the countdown", async ({
  page,
  context,
  baseURL,
}) => {
  await boxesDb().setOpensAt(fromNow(HOUR));
  await signInForE2e(context, baseURL!, "second");
  await page.goto("/");
  await expect(page).toHaveURL(/\/prelaunch$/);
  const logout = page.getByRole("button", { name: "Logout" });
  await whenInteractive(logout);
  await logout.click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/kudos");
  await expect(page).toHaveURL(/\/login$/);
});
