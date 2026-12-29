import { expect, test } from "@playwright/test";
import { signInForE2e } from "./support/session-cookie";

test.describe("anonymous visitor", () => {
  for (const path of ["/", "/awards"]) {
    test(`is redirected from ${path} to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByTestId("login-page")).toBeAttached();
    });
  }

  test("can open the login page", async ({ page }) => {
    const response = await page.goto("/login");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("signed-in user", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await signInForE2e(context, baseURL!);
  });

  test("is sent from the login page to the homepage", async ({ page }) => {
    await page.goto("/login");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("home-page")).toBeAttached();
  });

  test("can open the awards page", async ({ page }) => {
    const response = await page.goto("/awards");
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId("awards-page")).toBeAttached();
  });

  test("is signed out when the session cookie is removed", async ({ page, context }) => {
    await page.goto("/");
    await expect(page.getByTestId("home-page")).toBeAttached();
    await context.clearCookies();
    await page.goto("/awards");
    await expect(page).toHaveURL(/\/login$/);
  });
});

test("a forged session cookie does not grant access", async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "authjs.session-token", value: "not-a-real-token", url: baseURL!, httpOnly: true, sameSite: "Lax" },
  ]);
  await page.goto("/awards");
  await expect(page).toHaveURL(/\/login$/);
});

test("the login page does not ship protected award content to anonymous visitors", async ({ request }) => {
  const response = await request.get("/login");
  const body = await response.text();
  expect(response.status()).toBe(200);
  expect(body).not.toContain("15.000.000");
  expect(body).not.toContain("Âu Cơ Art Center");
  expect(body).not.toContain("Top Project Leader");
});
