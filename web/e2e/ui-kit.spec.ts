import { expect, test } from "@playwright/test";
import { signInForE2e } from "./support/session-cookie";

test.describe("shared UI pieces", () => {
  test.beforeEach(async ({ context, baseURL, page }) => {
    await signInForE2e(context, baseURL!);
    await page.goto("/dev/ui");
  });

  for (const kind of ["modal", "side panel"]) {
    test(`the ${kind} keeps focus inside, locks the page and gives focus back on Escape`, async ({ page }) => {
      const open = page.getByRole("button", { name: `Open ${kind}` });
      await open.click();
      const dialog = page.getByRole("dialog", { name: `Sample ${kind}` });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Đóng" })).toBeFocused();

      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press("Tab");
        const focusOnPageBehind = await dialog.evaluate(
          (element) => document.activeElement !== document.body && !element.contains(document.activeElement),
        );
        expect(focusOnPageBehind).toBe(false);
      }
      await dialog.getByRole("button", { name: "Đóng" }).focus();
      await page.keyboard.press("Tab");
      await expect(dialog.getByLabel("Sample field")).toBeFocused();
      await expect(open).not.toBeFocused();
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(open).toBeFocused();
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");
    });
  }

  test("the modal closes from its close button and from a click outside", async ({ page }) => {
    const dialog = page.getByRole("dialog", { name: "Sample modal" });
    await page.getByRole("button", { name: "Open modal" }).click();
    await dialog.getByRole("button", { name: "Đóng" }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole("button", { name: "Open modal" }).click();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  });

  test("closing tells the owner exactly once, whichever way it closes", async ({ page }) => {
    const dialog = page.getByRole("dialog", { name: "Sample modal" });
    await page.getByRole("button", { name: "Open modal" }).click();
    await dialog.getByRole("button", { name: "Đóng" }).click();
    await expect(page.getByText("Closed 1 times")).toBeVisible();
    await page.getByRole("button", { name: "Open modal" }).click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Closed 2 times")).toBeVisible();
    await page.getByRole("button", { name: "Open side panel" }).click();
    await page.mouse.click(5, 5);
    await expect(page.getByRole("dialog", { name: "Sample side panel" })).toBeHidden();
    await expect(page.getByText("Closed 3 times")).toBeVisible();
  });

  test("one dialog can hand over to another", async ({ page }) => {
    await page.getByRole("button", { name: "Open modal" }).click();
    await page.getByRole("button", { name: "Switch to side panel" }).click();
    await expect(page.getByRole("dialog", { name: "Sample side panel" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Sample modal" })).toBeHidden();
    await page.waitForTimeout(300);
    await expect(page.getByRole("dialog", { name: "Sample side panel" })).toBeVisible();
  });

  test("selecting text and letting go outside does not close the modal", async ({ page }) => {
    await page.getByRole("button", { name: "Open modal" }).click();
    const dialog = page.getByRole("dialog", { name: "Sample modal" });
    const field = await dialog.getByLabel("Sample field").boundingBox();
    await page.mouse.move(field!.x + 20, field!.y + 20);
    await page.mouse.down();
    await page.mouse.move(5, 5, { steps: 5 });
    await page.mouse.up();
    await expect(dialog).toBeVisible();
  });

  test("a toast raised from inside a modal is shown above it", async ({ page }) => {
    await page.getByRole("button", { name: "Open modal" }).click();
    const dialog = page.getByRole("dialog", { name: "Sample modal" });
    await dialog.getByRole("button", { name: "Toast from inside" }).click();
    await expect(dialog.getByRole("status")).toHaveText("Toast over modal");
    await expect(page.getByTestId("toast")).toBeHidden();
  });

  test("a toast announces a message and goes away", async ({ page }) => {
    await page.getByRole("button", { name: "Show toast" }).click();
    await expect(page.getByTestId("toast")).toHaveText("Sample toast");
    await expect(page.getByTestId("toast")).toHaveText("", { timeout: 5000 });
  });

  test("an avatar without a picture shows initials, and the empty state shows its text", async ({ page }) => {
    await expect(page.getByRole("img", { name: "Nguyễn Minh Anh" })).toHaveText("NA");
    await expect(page.getByText("Chưa có dữ liệu")).toBeVisible();
  });
});

test.describe("system pages", () => {
  test("an unknown address shows the Not Found page with status 404", async ({ page, context, baseURL }) => {
    await signInForE2e(context, baseURL!);
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "NOT FOUND" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText("The resource you’re looking for doesn’t exist");
  });

  test("a plain user is denied an admin-only page with status 403", async ({ page, context, baseURL }) => {
    await signInForE2e(context, baseURL!);
    const response = await page.goto("/dev/ui/admin-only");
    expect(response?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access Denied" })).toBeVisible();
    await expect(page.getByText("Admins only")).toHaveCount(0);
  });

  test("an admin can open an admin-only page", async ({ page, context, baseURL }) => {
    await signInForE2e(context, baseURL!, "admin");
    const response = await page.goto("/dev/ui/admin-only");
    expect(response?.status()).toBe(200);
    await expect(page.getByText("Admins only")).toBeVisible();
  });
});
