import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { expectNoSidewaysOverflow } from "./support/layout";
import { apiHeaders, signInForE2e } from "./support/session-cookie";
import { localSupabase } from "./support/supabase-local";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const MODAL = "Gửi lời cám ơn và ghi nhận đến đồng đội";

async function openWriteKudo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Mở menu thao tác nhanh" }).click();
  await page.getByRole("button", { name: "Viết KUDOS" }).click();
  const dialog = page.getByRole("dialog", { name: MODAL });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function chooseRecipient(page: Page, typed: string, name: string) {
  const field = page.getByRole("combobox", { name: "Người nhận" });
  await field.fill(typed);
  await page.getByRole("option", { name: new RegExp(name) }).click();
  await expect(field).toHaveValue(name);
}

async function chooseHashtags(page: Page, count: number) {
  await page.getByRole("button", { name: "Thêm hashtag" }).click();
  const options = page.getByRole("listbox", { name: "Hashtag" }).getByRole("option");
  for (let index = 0; index < count; index += 1) {
    await options.nth(index).click();
  }
  await page.keyboard.press("Escape");
}

async function feedRow(request: APIRequestContext, title: string) {
  const { url, publishableKey } = localSupabase();
  const response = await request.get(`${url}/rest/v1/kudos_feed?title=eq.${encodeURIComponent(title)}&select=*`, {
    headers: apiHeaders("shared", publishableKey),
  });
  const rows = (await response.json()) as Record<string, unknown>[];
  return rows[0];
}

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!);
});

test("a kudo with two hashtags and an image is sent and stored", async ({ page, request }) => {
  const title = `E2E ${randomUUID()}`;
  const dialog = await openWriteKudo(page);
  await chooseRecipient(page, "E2E Sec", "E2E Second");
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill(title);
  await dialog.getByRole("textbox", { name: "Lời nhắn" }).fill("Cảm ơn bạn rất nhiều");
  await expect(dialog.getByText("20/1.000")).toBeVisible();
  await chooseHashtags(page, 2);
  await dialog.getByLabel("Thêm ảnh").setInputFiles({ name: "team.png", mimeType: "image/png", buffer: PNG });
  await expect(dialog.getByRole("img", { name: "team.png" })).toBeVisible();

  await dialog.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("toast")).toHaveText("Đã gửi Kudos!");

  const row = await feedRow(request, title);
  expect(row.recipient_name).toBe("E2E Second");
  expect(row.body_text).toBe("Cảm ơn bạn rất nhiều");
  expect(row.hashtag_ids).toHaveLength(2);
  expect(row.image_paths).toHaveLength(1);
  expect(row.is_anonymous).toBe(false);
});

test("Gửi is marked unavailable until the required fields are filled, and says what is missing", async ({ page }) => {
  const dialog = await openWriteKudo(page);
  const send = dialog.getByRole("button", { name: "Gửi", exact: true });
  await expect(send).toHaveAttribute("aria-disabled", "true");

  await send.click({ force: true });
  await expect(dialog.getByRole("alert")).toHaveText("Bạn cần điền đủ Người nhận, Lời nhắn gửi và Hashtag để gửi Kudos!");
  await expect(dialog.getByRole("combobox", { name: "Người nhận" })).toHaveAttribute("aria-invalid", "true");
  await expect(dialog).toBeVisible();

  await chooseRecipient(page, "E2E Sec", "E2E Second");
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill("IDOL");
  await dialog.getByRole("textbox", { name: "Lời nhắn" }).fill("Thanks");
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await chooseHashtags(page, 1);
  await expect(send).toHaveAttribute("aria-disabled", "false");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
});

test("an anonymous kudo needs a nickname and stores it instead of the sender", async ({ page, request }) => {
  const title = `E2E ${randomUUID()}`;
  const dialog = await openWriteKudo(page);
  await chooseRecipient(page, "E2E Sec", "E2E Second");
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill(title);
  await dialog.getByRole("textbox", { name: "Lời nhắn" }).fill("Bí mật nhé");
  await chooseHashtags(page, 1);
  await expect(dialog.getByRole("textbox", { name: "Nickname ẩn danh" })).toHaveCount(0);

  await dialog.getByRole("checkbox", { name: "Gửi lời cám ơn và ghi nhận ẩn danh" }).check();
  const send = dialog.getByRole("button", { name: "Gửi", exact: true });
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await dialog.getByRole("textbox", { name: "Nickname ẩn danh" }).fill("Doraemon");
  await send.click();
  await expect(dialog).toBeHidden();

  const row = await feedRow(request, title);
  expect(row.is_anonymous).toBe(true);
  expect(row.sender_name).toBe("Doraemon");
});

test("a sixth hashtag cannot be chosen, and a chip can be removed", async ({ page }) => {
  const dialog = await openWriteKudo(page);
  await dialog.getByRole("button", { name: "Thêm hashtag" }).click();
  const options = page.getByRole("listbox", { name: "Hashtag" }).getByRole("option");
  await expect(options).toHaveCount(13);
  for (let index = 0; index < 5; index += 1) {
    await options.nth(index).click();
  }
  await expect(options.nth(5)).toHaveAttribute("aria-disabled", "true");
  await options.nth(5).click({ force: true });
  await expect(page.getByRole("listbox", { name: "Hashtag" }).locator('[aria-selected="true"]')).toHaveCount(5);
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("button", { name: "Thêm hashtag" })).toHaveCount(0);

  await dialog.getByRole("button", { name: "Bỏ #Toàn diện" }).click();
  await expect(dialog.getByRole("button", { name: "Thêm hashtag" })).toBeVisible();
});

test("the link box rejects a non-web address and inserts a valid link; a mention is stored", async ({ page, request }) => {
  const title = `E2E ${randomUUID()}`;
  const dialog = await openWriteKudo(page);
  await chooseRecipient(page, "E2E Sec", "E2E Second");
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill(title);
  const editor = dialog.getByRole("textbox", { name: "Lời nhắn" });
  await editor.click();
  await page.keyboard.type("Xem ");

  await dialog.getByRole("button", { name: "Chèn liên kết" }).click();
  const linkBox = page.getByRole("dialog", { name: "Thêm đường dẫn" });
  await page.keyboard.press("Escape");
  await expect(linkBox).toBeHidden();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Chèn liên kết" }).click();
  await linkBox.getByRole("textbox", { name: "Nội dung" }).fill("trang chủ");
  await linkBox.getByRole("textbox", { name: "URL" }).fill("javascript:alert(1)");
  await linkBox.getByRole("button", { name: "Lưu" }).click();
  await expect(linkBox.getByRole("alert")).toHaveText("URL phải bắt đầu bằng http:// hoặc https://");
  await linkBox.getByRole("textbox", { name: "URL" }).fill("https://sun-asterisk.com");
  await linkBox.getByRole("button", { name: "Lưu" }).click();
  await expect(linkBox).toBeHidden();
  await expect(editor.getByRole("link", { name: "trang chủ" })).toHaveAttribute("href", "https://sun-asterisk.com");

  await page.keyboard.type(" cùng @E2E Adm");
  await page.getByRole("option", { name: /E2E Admin/ }).click();
  await expect(editor).toContainText("@E2E Admin");

  await chooseHashtags(page, 1);
  await dialog.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(dialog).toBeHidden();

  const row = await feedRow(request, title);
  expect(row.body_html).toContain('<a href="https://sun-asterisk.com" target="_blank" rel="noopener noreferrer nofollow">trang chủ</a>');
  expect(row.body_html).toMatch(/<span data-mention="[0-9a-f-]{36}">@E2E Admin<\/span>/);
  expect(row.body_html).not.toContain("javascript");
});

test("typing straight after a toolbar click keeps every character", async ({ page }) => {
  const dialog = await openWriteKudo(page);
  const editor = dialog.getByRole("textbox", { name: "Lời nhắn" });
  await editor.click();
  await dialog.getByRole("button", { name: "In đậm" }).click();
  await page.keyboard.type("Cảm ơn bạn");
  await dialog.getByRole("button", { name: "In đậm" }).click();
  await page.keyboard.type(" rất nhiều");
  await page.keyboard.press("Enter");
  await dialog.getByRole("button", { name: "Danh sách đánh số" }).click();
  await page.keyboard.type("Giữ nhịp");
  await expect(editor.locator("strong")).toHaveText("Cảm ơn bạn");
  await expect(editor.locator("p").first()).toHaveText("Cảm ơn bạn rất nhiều");
  await expect(editor.locator("ol > li")).toHaveText("Giữ nhịp");
  await expect(dialog.getByRole("button", { name: "Danh sách đánh số" })).toHaveAttribute("aria-pressed", "true");
});

test("the rules panel opens from the floating button and leads to the write form", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mở menu thao tác nhanh" }).click();
  await page.getByRole("button", { name: "Thể lệ" }).click();
  const rules = page.getByRole("dialog", { name: "Thể lệ" });
  await expect(rules).toBeVisible();
  await expect(rules.getByRole("heading", { name: "KUDOS QUỐC DÂN" })).toBeVisible();
  await expect(rules.getByRole("img", { name: "Legend Hero" })).toBeVisible();
  await expect(rules.getByText("ROOT FURTHER", { exact: true })).toBeVisible();

  await rules.getByRole("button", { name: "Viết KUDOS" }).click();
  await expect(rules).toBeHidden();
  await expect(page.getByRole("dialog", { name: MODAL })).toBeVisible();

  await page.getByRole("dialog", { name: MODAL }).getByRole("button", { name: "Hủy" }).click();
  await expect(page.getByRole("dialog", { name: MODAL })).toBeHidden();
});

test("a kudo can be written and sent with the keyboard alone", async ({ page, request }) => {
  const title = `E2E ${randomUUID()}`;
  await page.goto("/");
  await page.getByRole("button", { name: "Mở menu thao tác nhanh" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Viết KUDOS" }).focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: MODAL });
  await expect(dialog.getByRole("combobox", { name: "Người nhận" })).toBeFocused();

  await page.keyboard.type("E2E");
  await expect(page.getByRole("option").first()).toHaveText(/E2E Admin/);
  await expect(page.getByRole("option", { name: /E2E Sunner/ })).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("combobox", { name: "Người nhận" })).toHaveValue("E2E Second");
  await page.keyboard.press("Tab");
  await page.keyboard.type(title);
  await dialog.getByRole("textbox", { name: "Lời nhắn" }).focus();
  await page.keyboard.type("Gõ bằng bàn phím");
  await dialog.getByRole("button", { name: "Thêm hashtag" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Gửi", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  expect((await feedRow(request, title)).body_text).toBe("Gõ bằng bàn phím");
});

test("an image that is not allowed is refused with a reason, and a chosen image can be removed", async ({ page }) => {
  const dialog = await openWriteKudo(page);
  await dialog.getByLabel("Thêm ảnh").setInputFiles({ name: "clip.gif", mimeType: "image/gif", buffer: PNG });
  await expect(dialog.getByText("Chỉ nhận ảnh JPEG, PNG hoặc WebP.")).toBeVisible();
  await dialog.getByLabel("Thêm ảnh").setInputFiles({ name: "team.png", mimeType: "image/png", buffer: PNG });
  await expect(dialog.getByRole("img", { name: "team.png" })).toBeVisible();
  await dialog.getByRole("button", { name: "Bỏ ảnh team.png" }).click();
  await expect(dialog.getByRole("img", { name: "team.png" })).toHaveCount(0);
});

test("Escape closes an untouched form but never throws away a draft", async ({ page }) => {
  const dialog = await openWriteKudo(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Viết KUDOS" }).click();
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill("IDOL");
  await page.keyboard.press("Escape");
  await page.mouse.click(5, 5);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Danh hiệu" })).toHaveValue("IDOL");

  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
});

test("a missing title is named, and the recipient list closes when the field is left", async ({ page }) => {
  const dialog = await openWriteKudo(page);
  await chooseRecipient(page, "E2E Sec", "E2E Second");
  await dialog.getByRole("textbox", { name: "Lời nhắn" }).fill("Thanks");
  await chooseHashtags(page, 1);
  await dialog.getByRole("button", { name: "Gửi", exact: true }).click({ force: true });
  await expect(dialog.getByRole("alert")).toHaveText("Danh hiệu cần từ 1 đến 100 ký tự.");

  await dialog.getByRole("combobox", { name: "Người nhận" }).fill("E2E");
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).focus();
  await page.waitForTimeout(600);
  await expect(page.getByRole("option")).toHaveCount(0);
});

test("the write form fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const dialog = await openWriteKudo(page);
  await expectNoSidewaysOverflow(page);
  const box = await dialog.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(375);
  await expect(dialog.getByRole("button", { name: "Gửi", exact: true })).toBeAttached();
});
