import { expect, test, type Page } from "@playwright/test";
import { kudosApi } from "./support/kudos-api";
import { expectNoSidewaysOverflow, whenInteractive } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

const board = (page: Page) =>
  page.getByRole("region", { name: "SPOTLIGHT BOARD" });
const cloud = (page: Page) => board(page).getByTestId("spotlight-view");
const nameOf = (page: Page, name: string) =>
  board(page).getByRole("button", { name, exact: true });

async function openBoard(page: Page) {
  await page.goto("/kudos");
  await whenInteractive(
    board(page).getByRole("searchbox", { name: "Tìm kiếm" }),
  );
}

test.beforeEach(async ({ context, baseURL }) => {
  await signInForE2e(context, baseURL!);
});

test("the total is the number of public kudos", async ({ page, request }) => {
  const api = kudosApi(request);
  const before = await api.count();
  await openBoard(page);
  const shown = Number(
    (await board(page).getByTestId("spotlight-total").textContent())!.replace(
      /\D/g,
      "",
    ),
  );
  const after = await api.count();
  expect(before).toBeGreaterThan(0);
  expect(shown).toBeGreaterThanOrEqual(before);
  expect(shown).toBeLessThanOrEqual(after);
  await expect(board(page).getByTestId("spotlight-total")).toHaveText(
    /^[\d.]+ KUDOS$/,
  );
});

test("every recipient appears once, at the same place after a reload", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  const sent = await api.send("shared", "second");
  const [row] = await api.feed(`id=eq.${sent.id}&select=recipient_name`);
  expect(row.recipient_name).toBe("E2E Second");
  const total = board(page).getByTestId("spotlight-total");
  const place = async () => {
    const box = (await nameOf(page, "E2E Second").boundingBox())!;
    return [Math.round(box.x), Math.round(box.y)];
  };
  await expect(async () => {
    await openBoard(page);
    await board(page).scrollIntoViewIfNeeded();
    await expect(nameOf(page, "E2E Second")).toHaveCount(1);
    const [count, first] = [await total.textContent(), await place()];
    await page.reload();
    await whenInteractive(
      board(page).getByRole("searchbox", { name: "Tìm kiếm" }),
    );
    await board(page).scrollIntoViewIfNeeded();
    expect(await total.textContent()).toBe(count);
    expect(await place()).toEqual(first);
  }).toPass({ timeout: 25_000 });
});

test("clicking a name opens the latest kudo that person received", async ({
  page,
  request,
}) => {
  const api = kudosApi(request);
  await api.send("shared", "second");
  const recipient = await api.profileId("second");
  await openBoard(page);
  await nameOf(page, "E2E Second").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/kudos\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").pop()!;
  const [opened] = await api.feed(`id=eq.${id}&select=title,recipient_id`);
  expect(opened.recipient_id).toBe(recipient);
  await expect(
    dialog.getByRole("heading", { name: opened.title }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(page).toHaveURL(/\/kudos$/);
});

test("hovering a name shows who and when", async ({ page, request }) => {
  await kudosApi(request).send("shared", "second");
  await openBoard(page);
  await nameOf(page, "E2E Second").hover();
  await expect(page.getByRole("tooltip")).toHaveText(
    /E2E Second.*\d{2}:\d{2} - \d{2}\/\d{2}\/\d{4}/,
  );
});

test("search highlights matching names without regard to marks", async ({
  page,
  request,
}) => {
  await kudosApi(request).send("shared", "second");
  await openBoard(page);
  const search = board(page).getByRole("searchbox", { name: "Tìm kiếm" });
  await expect(search).toHaveAttribute("maxlength", "100");
  await search.fill("e2e sec");
  await expect(nameOf(page, "E2E Second")).toHaveAttribute(
    "data-match",
    "true",
  );
  await expect(board(page).locator('button[data-match="true"]')).toHaveCount(1);
  await expect(
    board(page).locator('button[data-match="false"]').first(),
  ).toBeVisible();

  await search.fill("le thu ha");
  await expect(nameOf(page, "Lê Thu Hà")).toHaveAttribute("data-match", "true");

  await search.fill("zzzz-nobody");
  await expect(
    board(page).getByText("Không tìm thấy Sunner nào"),
  ).toBeVisible();

  await search.fill("");
  await expect(board(page).locator("button[data-match]")).toHaveCount(0);
});

test("pan and zoom work with the buttons and reset", async ({ page }) => {
  await openBoard(page);
  const view = cloud(page);
  await expect(view).toHaveAttribute("data-scale", "1");
  await expect(
    board(page).getByRole("button", { name: "Phóng to" }),
  ).toBeHidden();
  const toggle = board(page).getByRole("button", { name: "Pan/Zoom" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await board(page).getByRole("button", { name: "Phóng to" }).click();
  await expect(view).toHaveAttribute("data-scale", "1.5");
  await board(page).getByRole("button", { name: "Phóng to" }).click();
  await expect(view).toHaveAttribute("data-scale", "2");
  await board(page).getByRole("button", { name: "Thu nhỏ" }).click();
  await expect(view).toHaveAttribute("data-scale", "1.5");

  const box = (await view.boundingBox())!;
  const before = await view.getAttribute("data-x");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, {
    steps: 4,
  });
  await page.mouse.up();
  expect(await view.getAttribute("data-x")).not.toBe(before);

  await board(page).getByRole("button", { name: "Đặt lại" }).click();
  await expect(view).toHaveAttribute("data-scale", "1");
  await expect(view).toHaveAttribute("data-x", "0");
});

test("the board is usable with the keyboard", async ({ page, request }) => {
  await kudosApi(request).send("shared", "second");
  await openBoard(page);
  const view = cloud(page);
  await board(page).getByRole("button", { name: "Pan/Zoom" }).focus();
  await page.keyboard.press("Enter");
  await view.focus();
  await page.keyboard.press("+");
  await expect(view).toHaveAttribute("data-scale", "1.5");
  const x = await view.getAttribute("data-x");
  await page.keyboard.press("ArrowRight");
  expect(await view.getAttribute("data-x")).not.toBe(x);
  await page.keyboard.press("-");
  await expect(view).toHaveAttribute("data-scale", "1");
  await page.keyboard.press("+");
  await page.keyboard.press("0");
  await expect(view).toHaveAttribute("data-scale", "1");

  await nameOf(page, "E2E Second").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("the ticker lists the newest kudos", async ({ page, request }) => {
  await kudosApi(request).send("shared", "second");
  await openBoard(page);
  const lines = board(page)
    .getByTestId("spotlight-ticker")
    .getByRole("listitem");
  const count = await lines.count();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(6);
  for (const text of await lines.allTextContents()) {
    expect(text).toMatch(/^\d{2}:\d{2}(AM|PM) .+ đã nhận được một Kudos mới$/);
  }
});

test("the board fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openBoard(page);
  await board(page).scrollIntoViewIfNeeded();
  await expect(board(page).getByTestId("spotlight-total")).toBeVisible();
  await expectNoSidewaysOverflow(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
});

test("dragging never opens a name, and the keyboard still opens one afterwards", async ({
  page,
  request,
}) => {
  await kudosApi(request).send("shared", "second");
  await openBoard(page);
  const view = cloud(page);
  await board(page).getByRole("button", { name: "Pan/Zoom" }).click();
  await board(page).getByRole("button", { name: "Phóng to" }).click();
  await page.waitForTimeout(300);
  const visible = board(page).locator("button[data-node]");
  const target = (await visible.evaluateAll((nodes) => {
    const frame = document
      .querySelector('[data-testid="spotlight-view"]')!
      .getBoundingClientRect();
    const inside = nodes
      .map((node) => node.getBoundingClientRect())
      .find(
        (box) =>
          box.left > frame.left + 150 &&
          box.right < frame.right - 150 &&
          box.top > frame.top + 120 &&
          box.bottom < frame.bottom - 120,
      )!;
    return {
      x: inside.left + inside.width / 2,
      y: inside.top + inside.height / 2,
    };
  }))!;
  const x = await view.getAttribute("data-x");
  await page.mouse.move(target.x, target.y);
  await page.mouse.down();
  await page.mouse.move(target.x + 70, target.y + 10, { steps: 5 });
  await page.mouse.up();
  expect(await view.getAttribute("data-x")).not.toBe(x);
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL(/\/kudos$/);

  await nameOf(page, "E2E Second").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a double click opens the kudo once, so one close returns to the board", async ({
  page,
  request,
}) => {
  await kudosApi(request).send("shared", "second");
  await openBoard(page);
  await nameOf(page, "E2E Second").dblclick();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(500);
  await dialog.getByRole("button", { name: "Đóng" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/kudos$/);
});

test("the zoom controls come before the names for keyboard users, and names can be skipped", async ({
  page,
}) => {
  await openBoard(page);
  await board(page).getByRole("searchbox", { name: "Tìm kiếm" }).focus();
  await page.keyboard.press("Tab");
  await expect(
    board(page).getByRole("button", { name: "Pan/Zoom" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  const skip = board(page).getByRole("link", { name: "Bỏ qua danh sách tên" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() =>
      document.activeElement?.closest('[data-testid="spotlight-view"]'),
    ),
  ).toBeNull();
});
