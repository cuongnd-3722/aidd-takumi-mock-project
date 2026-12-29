import { expect, test } from "@playwright/test";

test("login shows the invitation and a single Google sign-in button", async ({ page }) => {
  await page.goto("/login");
  const main = page.getByRole("main");
  await expect(main.getByRole("img", { name: "ROOT FURTHER" })).toBeVisible();
  await expect(main).toContainText("Bắt đầu hành trình của bạn cùng SAA 2025.");
  await expect(main).toContainText("Đăng nhập để khám phá!");
  await expect(main.getByRole("button")).toHaveText(["LOGIN With Google"]);
  await expect(main.getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveText("Bản quyền thuộc về Sun* © 2025");
});

test("login header has a logo that cannot be clicked and no navigation or account", async ({ page }) => {
  await page.goto("/login");
  const header = page.getByRole("banner");
  await expect(header.getByRole("img", { name: "Sun* Annual Awards 2025" })).toBeVisible();
  await expect(header.getByRole("link")).toHaveCount(0);
  await expect(header.getByRole("navigation")).toHaveCount(0);
  await expect(header.getByRole("button")).toHaveCount(1);
  await expect(header.getByRole("button", { name: "Chọn ngôn ngữ" })).toBeVisible();
});

test("the Google button starts Google sign-in through Supabase", async ({ page, baseURL }) => {
  await page.route(/\/auth\/v1\/authorize/, (route) => route.fulfill({ status: 200, body: "supabase" }));
  await page.goto("/login");
  await page.getByRole("button", { name: "LOGIN With Google" }).click();
  await expect(page).toHaveURL(/\/auth\/v1\/authorize\?/);
  const target = new URL(page.url());
  expect(target.searchParams.get("provider")).toBe("google");
  expect(target.searchParams.get("redirect_to")).toBe(`${baseURL}/auth/callback`);
  expect(target.searchParams.get("code_challenge")).toBeTruthy();
});

test("a failed sign-in shows the error right under the button", async ({ page }) => {
  await page.goto("/login?error=OAuthCallbackError");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Đăng nhập không thành công. Vui lòng thử lại.");
});

test("login can be read in English", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Chọn ngôn ngữ" }).click();
  await page.getByRole("menuitemradio", { name: "EN" }).click();
  await expect(page.getByRole("main")).toContainText("Start your journey with SAA 2025.");
  await expect(page.getByRole("button", { name: "LOGIN With Google" })).toBeVisible();
});
