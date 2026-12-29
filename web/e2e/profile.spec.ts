import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { kudosApi } from "./support/kudos-api";
import { expectNoSidewaysOverflow, whenInteractive } from "./support/layout";
import { signInForE2e, type SessionFile } from "./support/session-cookie";

const listOf = (page: Page) => page.getByRole("region", { name: "KUDOS" });
const cardOf = (page: Page, title: string) =>
  listOf(page).getByRole("article", { name: title });
const statOf = (page: Page, label: string) =>
  page
    .getByRole("complementary", { name: "Thống kê của bạn" })
    .locator("dl > div", { hasText: label })
    .locator("dd");

async function pageAs(
  browser: Browser,
  baseURL: string,
  session: keyof SessionFile,
): Promise<Page> {
  const context = await browser.newContext();
  await signInForE2e(context, baseURL, session);
  return context.newPage();
}

async function showSent(page: Page) {
  await page.goto("/profile");
  const tabs = page.getByRole("button", { name: /^Đã nhận \(\d+\)$/ });
  await whenInteractive(tabs);
  await tabs.click();
  await page.getByRole("link", { name: /^Đã gửi \(\d+\)$/ }).click();
  await expect(page).toHaveURL(/\/profile\?tab=sent$/);
  await expect(
    page.getByRole("button", { name: /^Đã gửi \(\d+\)$/ }),
  ).toBeVisible();
}

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!);
});

test("the account menu opens my profile with my name and my counts", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const me = await api.profile("shared");
  await page.goto("/");
  const account = page.getByRole("button", { name: "Tài khoản" });
  await whenInteractive(account);
  await account.click();
  await page.getByRole("menuitem", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByRole("heading", { level: 1, name: me.name }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Bộ sưu tập icon của tôi" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "Bộ sưu tập icon của tôi" })
      .getByRole("listitem"),
  ).toHaveCount(6);
  await expect(
    page.getByRole("button", { name: "Mở Secret Box" }),
  ).toBeVisible();

  await expect(async () => {
    const stats = await api.stats("shared");
    await page.reload();
    await expect(statOf(page, "Số Kudos bạn nhận được:")).toHaveText(
      String(stats.kudos_received),
    );
    await expect(statOf(page, "Số Kudos bạn đã gửi:")).toHaveText(
      String(stats.kudos_sent),
    );
    await expect(statOf(page, "Số tim bạn nhận được:")).toHaveText(
      String(stats.heart_points),
    );
    await expect(
      page.getByRole("button", { name: `Đã nhận (${stats.kudos_received})` }),
    ).toBeVisible();
  }).toPass();
});

test("received is the default list; sent lists what I sent, my anonymous kudo included", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const got = await api.send("second", "shared");
  const plain = await api.send("shared", "second");
  const nickname = `Ẩn ${randomUUID().slice(0, 8)}`;
  const hidden = await api.send("shared", "second", { nickname });

  await page.goto("/profile");
  await expect(cardOf(page, got.title)).toBeVisible();
  await expect(cardOf(page, plain.title)).toHaveCount(0);
  await expect(
    cardOf(page, got.title).getByRole("button", { name: "Chỉnh sửa" }),
  ).toHaveCount(0);

  await showSent(page);
  await expect(cardOf(page, plain.title)).toBeVisible();
  await expect(cardOf(page, hidden.title)).toBeVisible();
  await expect(cardOf(page, hidden.title).getByTestId("sender")).toContainText(
    nickname,
  );
  await expect(cardOf(page, got.title)).toHaveCount(0);
});

test("another person's profile shows what they received and never the anonymous kudos they sent", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const api = kudosApi(request);
  const me = await api.profile("shared");
  const nickname = `Ẩn ${randomUUID().slice(0, 8)}`;
  const hidden = await api.send("shared", "second", { nickname });
  const plain = await api.send("shared", "second");
  const got = await api.send("second", "shared");

  const theirs = await pageAs(browser, baseURL!, "second");
  await theirs.goto(`/profile/${me.id}`);
  await expect(
    theirs.getByRole("heading", { level: 1, name: me.name }),
  ).toBeVisible();
  await expect(cardOf(theirs, got.title)).toBeVisible();
  await expect(cardOf(theirs, hidden.title)).toHaveCount(0);
  await expect(cardOf(theirs, plain.title)).toHaveCount(0);
  await expect(theirs.getByText(/^Đã nhận: \d+ Kudos$/)).toBeVisible();
  await expect(
    theirs.getByRole("button", { name: /^Đã (nhận|gửi) \(/ }),
  ).toHaveCount(0);
  await expect(
    theirs.getByRole("button", { name: "Mở Secret Box" }),
  ).toHaveCount(0);
  await expect(theirs.getByText("Số Kudos bạn nhận được:")).toHaveCount(0);
  await theirs.goto(`/profile/${me.id}?tab=sent`);
  await expect(cardOf(theirs, got.title)).toBeVisible();
  await expect(cardOf(theirs, hidden.title)).toHaveCount(0);
  await theirs.context().close();

  const second = await api.profile("second");
  await page.goto(`/profile/${second.id}`);
  const card = cardOf(page, hidden.title);
  await expect(card).toBeVisible();
  await expect(card.getByTestId("sender")).toContainText(nickname);
  await expect(card.getByTestId("sender").getByRole("link")).toHaveCount(0);
});

test("I can edit a kudo I sent: the text changes and the hearts stay", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const sent = await api.send("shared", "second");
  await api.heart("second", sent.id);
  const title = `E2E edited ${randomUUID()}`;

  await showSent(page);
  const edit = cardOf(page, sent.title).getByRole("button", {
    name: "Chỉnh sửa",
  });
  await whenInteractive(edit);
  await edit.click();
  const dialog = page.getByRole("dialog", {
    name: "Chỉnh sửa bài viết của bạn",
  });
  await expect(dialog).toBeVisible();
  const recipient = dialog.getByRole("textbox", { name: "Người nhận" });
  await expect(recipient).toHaveValue("E2E Second");
  await expect(recipient).not.toBeEditable();
  await expect(
    dialog.getByRole("checkbox", {
      name: "Gửi lời cám ơn và ghi nhận ẩn danh",
    }),
  ).toBeDisabled();
  await expect(dialog.getByRole("textbox", { name: "Danh hiệu" })).toHaveValue(
    sent.title,
  );
  await expect(dialog.getByRole("textbox", { name: "Lời nhắn" })).toHaveText(
    "Sent by a browser test",
  );

  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill(title);
  await dialog
    .getByRole("textbox", { name: "Lời nhắn" })
    .fill("Nội dung đã sửa");
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("toast")).toHaveText("Đã lưu thay đổi!");

  const card = cardOf(page, title);
  await expect(card).toBeVisible();
  await expect(card).toContainText("Nội dung đã sửa");
  await expect(card).toContainText("đã chỉnh sửa");
  await expect(card.getByRole("button", { name: /tim/i })).toContainText("1");
  await expect(cardOf(page, sent.title)).toHaveCount(0);

  const [row] = await api.feed(`id=eq.${sent.id}&select=id,title,heart_points`);
  expect(row.title).toBe(title);
  expect(row.heart_points).toBe(1);
});

test("closing the edit form without saving changes nothing", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const sent = await api.send("shared", "second");
  await showSent(page);
  const edit = cardOf(page, sent.title).getByRole("button", {
    name: "Chỉnh sửa",
  });
  await whenInteractive(edit);
  await edit.click();
  const dialog = page.getByRole("dialog", {
    name: "Chỉnh sửa bài viết của bạn",
  });
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill("Không lưu");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  await expect(cardOf(page, sent.title)).toBeVisible();
  const [row] = await api.feed(`id=eq.${sent.id}&select=id,title`);
  expect(row.title).toBe(sent.title);
});

test("nobody else can edit my kudo, even by calling the API directly", async ({
  request,
}) => {
  const api = kudosApi(request);
  const sent = await api.send("shared", "second");
  for (const session of ["second", "admin"] as const) {
    const response = await api.update(session, sent.id, "Hacked");
    expect(response.ok()).toBe(false);
  }
  const [row] = await api.feed(`id=eq.${sent.id}&select=id,title`);
  expect(row.title).toBe(sent.title);
});

test("a kudo marked spam stays in my sent list with a Spam badge and cannot be edited", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const api = kudosApi(request);
  const sent = await api.send("shared", "second");
  await api.setStatus(sent.id, "spam");

  await showSent(page);
  const card = cardOf(page, sent.title);
  await expect(card).toBeVisible();
  await expect(card.getByText("Spam", { exact: true })).toBeVisible();
  await expect(card.getByRole("button", { name: "Chỉnh sửa" })).toHaveCount(0);

  const theirs = await pageAs(browser, baseURL!, "second");
  await theirs.goto("/profile");
  await expect(theirs.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(cardOf(theirs, sent.title)).toHaveCount(0);
  await theirs.context().close();
  await api.setStatus(sent.id, "public");
});

test("the send button on another profile opens Write Kudo with that person filled in", async ({
  page,
  request,
}) => {
  const second = await kudosApi(request).profile("second");
  await page.goto(`/profile/${second.id}`);
  await expect(
    page.getByRole("heading", { name: `Bộ sưu tập icon của ${second.name}` }),
  ).toBeVisible();
  const send = page.getByRole("button", {
    name: `Gửi lời cảm ơn và ghi nhận tới ${second.name}`,
  });
  await whenInteractive(send);
  await send.click();
  const dialog = page.getByRole("dialog", {
    name: "Gửi lời cám ơn và ghi nhận đến đồng đội",
  });
  await expect(
    dialog.getByRole("combobox", { name: "Người nhận" }),
  ).toHaveValue(second.name);
});

test("names on the board lead to that person's profile", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const second = await api.profile("second");
  const sent = await api.send("shared", "second");
  await page.goto("/kudos");
  const card = page
    .getByRole("region", { name: "ALL KUDOS" })
    .getByRole("article", { name: sent.title });
  await card
    .getByTestId("recipient")
    .getByRole("link", { name: second.name })
    .click();
  await expect(page).toHaveURL(new RegExp(`/profile/${second.id}$`));
  await expect(
    page.getByRole("heading", { level: 1, name: second.name }),
  ).toBeVisible();
});

test("my own profile address redirects to /profile and an unknown one is not found", async ({
  page,
  request,
}) => {
  const me = await kudosApi(request).profile("shared");
  await page.goto(`/profile/${me.id}`);
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByRole("heading", { level: 1, name: me.name }),
  ).toBeVisible();
  for (const id of ["20000000-0000-4000-8000-999999999999", "abc"]) {
    const response = await page.goto(`/profile/${id}`);
    expect(response!.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "NOT FOUND" }),
    ).toBeVisible();
  }
});

test("both profiles fit a phone without sideways scrolling", async ({
  page,
  request,
}) => {
  const second = await kudosApi(request).profile("second");
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of [
    "/profile",
    "/profile?tab=sent",
    `/profile/${second.id}`,
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 2, name: /^Bộ sưu tập icon của/ }),
    ).toBeVisible();
    await expectNoSidewaysOverflow(page);
  }
});

test("a formatting-only change counts as unsaved work, and a failed save says so", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const sent = await api.send("shared", "second");
  await showSent(page);
  const edit = cardOf(page, sent.title).getByRole("button", {
    name: "Chỉnh sửa",
  });
  await whenInteractive(edit);
  await edit.click();
  const dialog = page.getByRole("dialog", {
    name: "Chỉnh sửa bài viết của bạn",
  });
  const body = dialog.getByRole("textbox", { name: "Lời nhắn" });
  await body.click();
  await page.keyboard.press("ControlOrMeta+a");
  await dialog.getByRole("button", { name: "In đậm" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();

  await api.setStatus(sent.id, "spam");
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Kudos này đã bị ẩn nên không thể chỉnh sửa.",
  );
  await api.setStatus(sent.id, "public");
  await dialog.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(dialog).toBeHidden();
  const [row] = await api.feed(`id=eq.${sent.id}&select=*`);
  expect((row as unknown as { body_html: string }).body_html).toContain(
    "<strong>",
  );
});

test("avatars link to the profile too, a spam card offers no link to copy, and the list menu keeps keyboard focus", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const second = await api.profile("second");
  const sent = await api.send("shared", "second");
  const spam = await api.send("shared", "second");
  await api.setStatus(spam.id, "spam");

  await showSent(page);
  await expect(
    page.getByRole("button", { name: /^Đã gửi \(\d+\)$/ }),
  ).toBeFocused();
  await expect(
    cardOf(page, spam.title).getByRole("button", { name: "Copy Link" }),
  ).toHaveCount(0);
  await expect(
    cardOf(page, sent.title).getByRole("button", { name: "Copy Link" }),
  ).toBeVisible();
  await cardOf(page, sent.title)
    .getByTestId("recipient")
    .locator(`a[href="/profile/${second.id}"]`)
    .first()
    .click();
  await expect(page).toHaveURL(new RegExp(`/profile/${second.id}$`));
  await api.setStatus(spam.id, "public");
});
