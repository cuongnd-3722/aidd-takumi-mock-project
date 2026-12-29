import { expect, test, type Page } from "@playwright/test";
import { kudosApi } from "./support/kudos-api";
import { expectNoSidewaysOverflow, whenInteractive } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

const NEWEST = "order=created_at.desc,id.desc";
const TOP = "order=heart_points.desc,created_at.asc,id.asc&limit=5";

const feedOf = (page: Page) => page.getByRole("region", { name: "ALL KUDOS" });
const highlightOf = (page: Page) =>
  page.getByRole("region", { name: "HIGHLIGHT KUDOS" });
const cardOf = (page: Page, title: string) =>
  feedOf(page).getByRole("article", { name: title });

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!);
});

test("the Sun* Kudos entry points lead to the board", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "ABOUT KUDOS" }).click();
  await expect(page).toHaveURL(/\/kudos$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Hệ thống ghi nhận và cảm ơn",
    }),
  ).toBeVisible();

  await page.goto("/");
  await page
    .getByRole("region", { name: "Sun* Kudos" })
    .getByRole("link", { name: "Chi tiết" })
    .click();
  await expect(page).toHaveURL(/\/kudos$/);

  await page.goto("/awards");
  const nav = page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .first();
  await nav.getByRole("link", { name: "Sun* Kudos" }).click();
  await expect(page).toHaveURL(/\/kudos$/);
  await expect(nav.getByRole("link", { name: "Sun* Kudos" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Sun* Kudos" })
    .click();
  await expect(page).toHaveURL(/\/kudos$/);
});

test("the feed lists public kudos newest first and loads more on scroll", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const fresh = await api.send("second", "shared");
  await page.goto("/kudos");
  const cards = feedOf(page).getByRole("article");
  await expect(cards).toHaveCount(20);
  const shown = await cards.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("data-kudo")!),
  );
  expect(shown).toContain(fresh.id);
  const stored = await api.feed(
    `id=in.(${shown.join(",")})&${NEWEST}&select=id`,
  );
  expect(shown).toEqual(stored.map((kudo) => kudo.id));
  await cards.nth(19).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 4000);
  await expect.poll(() => cards.count()).toBeGreaterThan(20);
  const ids = await cards.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("data-kudo")),
  );
  expect(new Set(ids).size).toBe(ids.length);
});

test("hashtag and department filters combine, stay after a reload and clear on a second click", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const [sample] = await api.feed(
    `${NEWEST}&recipient_department_id=not.is.null&limit=1&select=*`,
  );
  const tag = { id: sample.hashtag_ids[0], name: sample.hashtag_names[0] };
  const department = {
    id: sample.recipient_department_id!,
    code: sample.recipient_department_code!,
  };
  const expected = await api.feed(
    `${NEWEST}&hashtag_ids=cs.{${tag.id}}&recipient_department_id=eq.${department.id}&limit=20&select=id,title`,
  );
  const top = await api.feed(
    `${TOP}&hashtag_ids=cs.{${tag.id}}&recipient_department_id=eq.${department.id}&select=id,title`,
  );

  await page.goto("/kudos");
  await page.getByRole("button", { name: "Hashtag", exact: true }).click();
  await page.getByRole("option", { name: `#${tag.name}`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`hashtag=${tag.id}$`));
  await page.getByRole("button", { name: "Phòng ban", exact: true }).click();
  await page
    .getByRole("option", { name: department.code, exact: true })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`hashtag=${tag.id}&department=${department.id}$`),
  );

  const cards = feedOf(page).getByRole("article");
  await expect(cards).toHaveCount(expected.length);
  await expect(cards.first()).toHaveAccessibleName(expected[0].title);
  for (const card of await cards.all()) {
    await expect(
      card.getByRole("button", { name: `#${tag.name}`, exact: true }),
    ).toBeAttached();
    await expect(card.getByTestId("recipient")).toContainText(department.code);
  }
  await expect(highlightOf(page).getByText(`1/${top.length}`)).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("button", { name: `Hashtag: #${tag.name}` }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: `Phòng ban: ${department.code}` }),
  ).toBeVisible();
  await expect(cards).toHaveCount(expected.length);

  await page.getByRole("button", { name: `Hashtag: #${tag.name}` }).click();
  await expect(
    page.getByRole("option", { name: `#${tag.name}`, exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("option", { name: `#${tag.name}`, exact: true }).click();
  await expect(page).toHaveURL(
    new RegExp(`/kudos\\?department=${department.id}$`),
  );
});

test("a hashtag on a card sets the filter, and an empty result says so", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const sent = await api.send("second", "shared");
  const [sample] = await api.feed(`id=eq.${sent.id}&select=*`);
  await page.goto("/kudos");
  await cardOf(page, sent.title)
    .getByRole("button", { name: `#${sample.hashtag_names[0]}`, exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`hashtag=${sample.hashtag_ids[0]}$`));

  await page.goto("/kudos?hashtag=999");
  await expect(
    feedOf(page).getByText("Hiện tại chưa có Kudos nào."),
  ).toBeVisible();
  await expect(
    highlightOf(page).getByText("Hiện tại chưa có Kudos nào."),
  ).toBeVisible();
});

test("Highlight shows the five most-hearted kudos and its arrows stop at both ends", async ({
  page,
  request,
}) => {
  const top = await kudosApi(request).feed(`${TOP}&select=id,title`);
  await page.goto("/kudos");
  const highlight = highlightOf(page);
  const previous = highlight
    .getByRole("button", { name: "Kudos trước" })
    .first();
  const next = highlight
    .getByRole("button", { name: "Kudos tiếp theo" })
    .first();
  const active = highlight.locator('article[aria-current="true"]');

  await expect(highlight.getByRole("article")).toHaveCount(5);
  await expect(highlight.getByText("1/5")).toBeVisible();
  await expect(active).toHaveAccessibleName(top[0].title);
  await expect(previous).toBeDisabled();
  for (let step = 1; step < 5; step += 1) {
    await next.click();
    await expect(highlight.getByText(`${step + 1}/5`)).toBeVisible();
    await expect(active).toHaveAccessibleName(top[step].title);
  }
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(highlight.getByText("4/5")).toBeVisible();
});

test("a heart toggles, survives a reload, and is not offered on my own kudo", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const theirs = await api.send("second", "shared");
  const mine = await api.send("shared", "second");
  await page.goto("/kudos");

  const heart = cardOf(page, theirs.title).getByRole("button", {
    name: "Thả tim",
  });
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  await expect(heart).toHaveText("0");
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(heart).toHaveText("1");
  await expect
    .poll(
      async () =>
        (await api.feed(`id=eq.${theirs.id}&select=heart_points`))[0]
          .heart_points,
    )
    .toBe(1);

  await page.reload();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(heart).toHaveText("1");
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  await expect(heart).toHaveText("0");
  await expect
    .poll(
      async () =>
        (await api.feed(`id=eq.${theirs.id}&select=heart_points`))[0]
          .heart_points,
    )
    .toBe(0);

  await expect(
    cardOf(page, mine.title).getByRole("button", { name: "Thả tim" }),
  ).toBeDisabled();
});

test("an anonymous kudo shows the nickname and no way to the sender", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const kudo = await api.send("second", "shared", {
    nickname: "Anh Hùng Xạ Điêu",
  });
  const senderId = await api.profileId("second");
  await page.goto("/kudos");
  const sender = cardOf(page, kudo.title).getByTestId("sender");
  await expect(sender).toContainText("Anh Hùng Xạ Điêu");
  await expect(sender).toContainText("Người gửi ẩn danh");
  await expect(sender.getByRole("link")).toHaveCount(0);
  await expect(
    cardOf(page, kudo.title).getByTestId("recipient").getByRole("link"),
  ).toHaveCount(1);
  expect(await cardOf(page, kudo.title).innerHTML()).not.toContain(senderId);
});

test("Copy Link copies the kudo address, and that address opens the kudo on its own page", async ({
  page,
  request,
  context,
  baseURL,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const kudo = await kudosApi(request).send("second", "shared", {
    body: "Dòng một của lời cảm ơn",
  });
  await page.goto("/kudos");
  await cardOf(page, kudo.title)
    .getByRole("button", { name: "Copy Link" })
    .click();
  await expect(page.getByTestId("toast")).toHaveText(
    "Link copied — ready to share!",
  );
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(`${baseURL}/kudos/${kudo.id}`);

  await page.goto(copied);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const detail = page.getByRole("article", { name: kudo.title });
  await expect(detail).toContainText("Dòng một của lời cảm ơn");
  await detail.getByRole("link", { name: "Đóng" }).click();
  await expect(page).toHaveURL(/\/kudos$/);
});

test("a kudo opens over the board and closing returns to it", async ({
  page,
  request,
}) => {
  const [top] = await kudosApi(request).feed(`${TOP}&select=id,title`);
  await page.goto("/kudos");
  const dialog = page.getByRole("dialog", { name: top.title });
  const open = highlightOf(page)
    .locator('article[aria-current="true"]')
    .getByRole("button", { name: "Xem chi tiết" });
  await whenInteractive(open);
  await open.click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/kudos/${top.id}$`));
  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/kudos$/);

  await page.goForward();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/kudos$/);
});

test("an unknown or spam kudo address shows the not-found page", async ({
  page,
}) => {
  for (const id of [
    "20000000-0000-4000-8000-999999999999",
    "20000000-0000-4000-8000-000000000026",
    "abc",
  ]) {
    const response = await page.goto(`/kudos/${id}`);
    expect(response!.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "NOT FOUND" }),
    ).toBeVisible();
  }
});

test("the sidebar shows my numbers and the pill opens the write form", async ({
  page,
  request,
  context,
  baseURL,
}) => {
  await signInForE2e(context, baseURL!, "admin");
  const stats = await kudosApi(request).stats("admin");
  await page.goto("/kudos");
  const sidebar = page.getByRole("complementary", { name: "Thống kê của bạn" });
  const row = (label: string) =>
    sidebar.locator("div", { hasText: label }).last().locator("dd");
  await expect(row("Số Kudos bạn nhận được:")).toHaveText(
    String(stats.kudos_received),
  );
  await expect(row("Số Kudos bạn đã gửi:")).toHaveText(
    String(stats.kudos_sent),
  );
  await expect(row("Số tim bạn nhận được:")).toHaveText(
    String(stats.heart_points),
  );
  await expect(row("Số Secret Box bạn đã mở:")).toHaveText(
    String(stats.boxes_opened),
  );
  await expect(row("Số Secret Box chưa mở:")).toHaveText(
    String(stats.boxes_unopened),
  );
  await expect(
    sidebar.getByRole("button", { name: "Mở Secret Box" }),
  ).toBeDisabled();
  await expect(sidebar.getByText("Chưa có dữ liệu")).toBeVisible();

  await page
    .getByRole("button", {
      name: "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?",
    })
    .click();
  await expect(
    page.getByRole("dialog", {
      name: "Gửi lời cám ơn và ghi nhận đến đồng đội",
    }),
  ).toBeVisible();
});

test("hovering a person shows their card, and Gửi KUDO starts a kudo to them", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const kudo = await api.send("shared", "second");
  const stats = await api.stats("second");
  await page.goto("/kudos");
  await cardOf(page, kudo.title)
    .getByTestId("recipient")
    .getByRole("link", { name: "E2E Second" })
    .hover();
  const preview = page.getByRole("group", { name: "E2E Second" });
  await expect(preview).toContainText("E2E Second");
  await expect(preview).toContainText(
    `Số Kudos nhận được: ${stats.kudos_received}`,
  );
  await preview.getByRole("button", { name: "Gửi KUDO" }).click();
  const dialog = page.getByRole("dialog", {
    name: "Gửi lời cám ơn và ghi nhận đến đồng đội",
  });
  await expect(
    dialog.getByRole("combobox", { name: "Người nhận" }),
  ).toHaveValue("E2E Second");
});

test("the profile search leads to a profile address", async ({
  page,
  request,
}) => {
  const id = await kudosApi(request).profileId("second");
  await page.goto("/kudos");
  await whenInteractive(
    page.getByRole("combobox", { name: "Tìm kiếm profile Sunner" }),
  );
  await page
    .getByRole("combobox", { name: "Tìm kiếm profile Sunner" })
    .fill("E2E Sec");
  await page.getByRole("option", { name: /E2E Second/ }).click();
  await expect(page).toHaveURL(new RegExp(`/profile/${id}$`));
});

test("the board has no console errors and fits a phone screen", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/kudos");
  await expect(feedOf(page).getByRole("article").first()).toBeVisible();
  await expectNoSidewaysOverflow(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test("a person's card also opens inside the Highlight carousel, fully on screen", async ({
  page,
}) => {
  await page.goto("/kudos");
  const link = highlightOf(page)
    .locator('article[aria-current="true"]')
    .getByTestId("recipient")
    .getByRole("link");
  await whenInteractive(link);
  const name = (await link.textContent())!;
  await link.hover();
  const preview = page.getByRole("group", { name });
  await expect(preview).toContainText("Số Kudos nhận được:");
  await expect(preview).toBeInViewport({ ratio: 1 });
  const box = (await preview.boundingBox())!;
  const onTop = await page.evaluate(
    ([x, y]) =>
      document.elementFromPoint(x, y)?.closest('[role="group"]') !== null,
    [box.x + box.width / 2, box.y + box.height - 20],
  );
  expect(onTop).toBe(true);
});

test("a kudo sent from the board appears at the top of the feed", async ({
  page,
}) => {
  await page.goto("/kudos");
  const pill = page.getByRole("button", {
    name: "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?",
  });
  await whenInteractive(pill);
  await pill.click();
  const dialog = page.getByRole("dialog", {
    name: "Gửi lời cám ơn và ghi nhận đến đồng đội",
  });
  const title = `E2E BOARD ${Date.now()}`;
  await dialog.getByRole("combobox", { name: "Người nhận" }).fill("E2E Sec");
  await page.getByRole("option", { name: /E2E Second/ }).click();
  await dialog.getByRole("textbox", { name: "Danh hiệu" }).fill(title);
  await dialog.getByRole("textbox", { name: "Lời nhắn" }).fill("Cảm ơn bạn");
  await page.getByRole("button", { name: "Thêm hashtag" }).click();
  await page
    .getByRole("listbox", { name: "Hashtag" })
    .getByRole("option")
    .first()
    .click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(cardOf(page, title)).toBeVisible();
  await expect(page).toHaveURL(/\/kudos$/);
});

test("a filter id the database cannot hold is ignored", async ({ page }) => {
  const response = await page.goto("/kudos?hashtag=100000&department=40000");
  expect(response!.status()).toBe(200);
  await expect(
    page.getByRole("button", { name: "Hashtag", exact: true }),
  ).toBeVisible();
});

test("the filter list works from the keyboard", async ({ page }) => {
  await page.goto("/kudos");
  const button = page.getByRole("button", { name: "Phòng ban", exact: true });
  await whenInteractive(button);
  await button.focus();
  await page.keyboard.press("ArrowDown");
  const options = page
    .getByRole("listbox", { name: "Phòng ban" })
    .getByRole("option");
  await expect(options.first()).toBeFocused();
  await page.keyboard.press("End");
  await expect(options.last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(options.first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(options.first()).toBeHidden();
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(options.first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/department=\d+/);
});
