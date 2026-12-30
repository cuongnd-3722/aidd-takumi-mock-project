import { expect, test } from "@playwright/test";
import { expectNoSidewaysOverflow } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!);
});

test("header shows the three destinations and marks the current page", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  await expect(
    nav.getByRole("link", { name: "About SAA 2025" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    nav.getByRole("link", { name: "Awards Information" }),
  ).not.toHaveAttribute("aria-current", "page");

  await nav.getByRole("link", { name: "Awards Information" }).click();
  await expect(page).toHaveURL(/\/awards$/);
  await expect(
    nav.getByRole("link", { name: "Awards Information" }),
  ).toHaveAttribute("aria-current", "page");

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Sun* Annual Awards 2025" })
    .click();
  await expect(page).toHaveURL(/\/$/);
});

test("the footer opens the community standards page, in either language", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Tiêu chuẩn chung" })
    .click();
  await expect(page).toHaveURL(/\/standards$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Tiêu chuẩn chung" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Tiêu chuẩn cộng đồng" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Tiêu chuẩn bảo mật" }),
  ).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(12);
  await expect(
    page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Tiêu chuẩn chung" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("toast")).toBeEmpty();
  for (const width of [768, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await expectNoSidewaysOverflow(page);
  }
});

test("the Write Kudo toolbar links to the standards in a new tab, so the draft is kept", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mở menu thao tác nhanh" }).click();
  await page.getByRole("button", { name: "Viết KUDOS" }).click();
  const link = page
    .getByRole("dialog")
    .getByRole("link", { name: "Tiêu chuẩn cộng đồng" });
  await expect(link).toHaveAttribute("href", "/standards");
  await expect(link).toHaveAttribute("target", "_blank");
});

test("language menu switches the whole page to English and remembers it", async ({
  page,
}) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Chọn ngôn ngữ" });
  await expect(trigger).toHaveText("VN");
  await trigger.click();
  const menu = page.getByRole("menu", { name: "Chọn ngôn ngữ" });
  await expect(menu.getByRole("menuitemradio", { name: "VN" })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  await trigger.click();
  await menu.getByRole("menuitemradio", { name: "EN" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("contentinfo")).toContainText(
    "Copyright belongs to Sun* © 2025",
  );
  await expect(
    page.getByRole("button", { name: "Choose language" }),
  ).toHaveText("EN");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("account menu offers Profile and Logout, and closes on outside click", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Tài khoản" }).click();
  const menu = page.getByRole("menu", { name: "Tài khoản" });
  await expect(menu.getByRole("menuitem")).toHaveText(["Profile", "Logout"]);

  await page.mouse.click(5, 400);
  await expect(menu).toBeHidden();

  await page.getByRole("button", { name: "Tài khoản" }).click();
  await menu.getByRole("menuitem", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(menu).toBeHidden();
});

test("logout ends the session and returns to login", async ({
  page,
  context,
  baseURL,
}) => {
  await context.clearCookies();
  await signInForE2e(context, baseURL!, "disposable");
  await page.goto("/");
  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByRole("menuitem", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/awards");
  await expect(page).toHaveURL(/\/login$/);
});

test("footer repeats the navigation and shows the copyright", async ({
  page,
}) => {
  await page.goto("/awards");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("Bản quyền thuộc về Sun* © 2025");
  const nav = footer.getByRole("navigation", { name: "Điều hướng cuối trang" });
  await expect(
    nav.getByRole("link", { name: "Awards Information" }),
  ).toHaveAttribute("aria-current", "page");

  await expect(
    nav.getByRole("link", { name: "Tiêu chuẩn chung" }),
  ).toHaveAttribute("href", "/standards");
  const tops = await nav
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => Math.round(link.getBoundingClientRect().top)),
    );
  expect(new Set(tops).size).toBe(1);
  const copyright = footer.getByText("Bản quyền thuộc về Sun* © 2025");
  expect((await copyright.boundingBox())!.height).toBeLessThanOrEqual(30);
  await expect(footer.getByRole("img")).toHaveCount(0);
  await expect(footer.locator("img")).toBeVisible();

  await nav.getByRole("link", { name: "About SAA 2025" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("the Sun* Kudos block describes the programme and links to the board", async ({
  page,
}) => {
  await page.goto("/");
  const kudos = page.getByRole("region", { name: "Sun* Kudos" });
  await expect(kudos).toContainText("Phong trào ghi nhận");
  await expect(kudos).toContainText("ĐIỂM MỚI CỦA SAA 2025");
  await expect(kudos.getByRole("link", { name: "Chi tiết" })).toHaveAttribute(
    "href",
    "/kudos",
  );
});

test("on a phone the header still offers every destination without sideways scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  for (const item of [
    nav.getByRole("link", { name: "About SAA 2025" }),
    nav.getByRole("link", { name: "Awards Information" }),
    nav.getByRole("link", { name: "Sun* Kudos" }),
  ]) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByTestId("countdown-minutes")).toHaveText("00");
  await expectNoSidewaysOverflow(page);
});

test("menus work from the keyboard and give focus back when closed", async ({
  page,
}) => {
  await page.goto("/");
  const language = page.getByRole("button", { name: "Chọn ngôn ngữ" });
  await language.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "VN" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitemradio", { name: "EN" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(language).toBeFocused();

  const account = page.getByRole("button", { name: "Tài khoản" });
  await account.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Profile" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("menuitem", { name: "Logout" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("pages load without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.goto("/awards#mvp");
  await expect(page.locator("#mvp").getByRole("heading")).toBeInViewport();
  expect(errors).toEqual([]);
});

for (const [session, name] of [
  ["shared", "E2E Sunner"],
  ["second", "E2E Second"],
] as const) {
  test(`the account menu shows who is signed in (${name})`, async ({
    page,
    context,
    baseURL,
  }) => {
    await signInForE2e(context, baseURL!, session);
    await page.goto("/");
    await page.getByRole("button", { name: "Tài khoản" }).click();
    await expect(page.getByRole("menu").getByText(name)).toBeVisible();
  });
}
