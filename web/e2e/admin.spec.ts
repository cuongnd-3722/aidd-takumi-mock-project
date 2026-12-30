import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { boxesDb } from "./support/boxes-db";
import { kudosApi } from "./support/kudos-api";
import { expectNoSidewaysOverflow, whenInteractive } from "./support/layout";
import { signInForE2e } from "./support/session-cookie";

const BOM = "\uFEFF";

async function asAdmin(page: Page, baseURL: string) {
  await signInForE2e(page.context(), baseURL, "admin");
}

async function openAccountMenu(page: Page) {
  const trigger = page.getByRole("button", { name: "Tài khoản" });
  await whenInteractive(trigger);
  await trigger.click();
  return page.getByRole("menu", { name: "Tài khoản" });
}

test("a normal user gets Access Denied on every admin page and export, and has no Dashboard item", async ({
  page,
  context,
  baseURL,
}) => {
  await signInForE2e(context, baseURL!, "shared");
  for (const path of [
    "/admin",
    "/admin/review",
    "/admin/users",
    "/admin/settings",
  ]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(403);
    await expect(
      page.getByRole("heading", { name: "Access Denied" }),
    ).toBeVisible();
  }
  for (const kind of ["overview", "review", "users"]) {
    const response = await context.request.get(`/admin/export/${kind}`);
    expect(response.status()).toBe(403);
    expect(await response.text()).not.toContain("@");
  }
  await page.goto("/");
  const menu = await openAccountMenu(page);
  await expect(menu.getByRole("menuitem", { name: "Profile" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Dashboard" })).toHaveCount(
    0,
  );
});

test("a signed-out visitor is sent to the login page", async ({
  page,
  request,
}) => {
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/login/);
  const response = await request.get("/admin/export/users", {
    maxRedirects: 0,
  });
  expect([302, 303, 307, 401, 403]).toContain(response.status());
});

test("an admin reaches the dashboard from the account menu and sees the overview per unit", async ({
  page,
  baseURL,
}) => {
  await asAdmin(page, baseURL!);
  await page.goto("/");
  const menu = await openAccountMenu(page);
  await menu.getByRole("menuitem", { name: "Dashboard" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Overview" }),
  ).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Admin" });
  await expect(nav.getByRole("link", { name: "Overview" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const name of ["Review content", "User", "Settings"]) {
    await expect(nav.getByRole("link", { name })).toBeVisible();
  }

  const table = page.getByRole("table");
  for (const name of [
    "No",
    "Unit",
    "Total member",
    "Total sent kudos",
    "Total received kudos",
    "Total user have at least one kudos",
    "Total received secret box",
  ]) {
    await expect(
      table.getByRole("columnheader", { name, exact: true }),
    ).toBeVisible();
  }
  const all = table.getByRole("row").nth(1);
  await expect(all.getByRole("cell").nth(1)).toHaveText("All");
  await expect(table.getByRole("row", { name: /CEVC1/ }).first()).toBeVisible();

  await page.getByLabel("Start date").fill("2001-01-01");
  await page.getByLabel("End date").fill("2001-01-02");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/from=2001-01-01&to=2001-01-02/);
  await expect(all.getByRole("cell").nth(3)).toHaveText("0");
  await expect(all.getByRole("cell").nth(2)).not.toHaveText("0");
});

test("an admin marks a kudo Spam and restores it; the board and the author's profile follow", async ({
  page,
  baseURL,
  request,
}) => {
  const api = kudosApi(request);
  const kudo = await api.send("second", "boxes");
  await asAdmin(page, baseURL!);
  await page.goto(`/admin/review?q=${encodeURIComponent(kudo.title)}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Review content" }),
  ).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: kudo.title });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("E2E Second");
  await expect(row).toContainText("E2E Vault");
  await expect(row.getByTestId("status")).toHaveText("Public");

  await row.getByRole("button", { name: "Mark Spam" }).click();
  const confirm = page.getByRole("dialog", { name: "Mark Spam" });
  await expect(confirm).toContainText(kudo.title);
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(row.getByTestId("status")).toHaveText("Public");

  await row.getByRole("button", { name: "Mark Spam" }).click();
  await page
    .getByRole("dialog", { name: "Mark Spam" })
    .getByRole("button", { name: "Mark Spam" })
    .click();
  await expect(row.getByTestId("status")).toHaveText("Spam");
  expect(await api.feed(`id=eq.${kudo.id}`)).toHaveLength(0);

  await page.goto(
    `/admin/review?status=spam&q=${encodeURIComponent(kudo.title)}`,
  );
  await expect(
    page.getByRole("row").filter({ hasText: kudo.title }),
  ).toHaveCount(1);
  await page.goto(
    `/admin/review?status=public&q=${encodeURIComponent(kudo.title)}`,
  );
  await expect(page.getByText("No data")).toBeVisible();

  await signInForE2e(page.context(), baseURL!, "second");
  await page.goto("/profile?tab=sent");
  const card = page.getByRole("article").filter({ hasText: kudo.title });
  await expect(card.getByText("Spam", { exact: true })).toBeVisible();

  await asAdmin(page, baseURL!);
  await page.goto(`/admin/review?q=${encodeURIComponent(kudo.title)}`);
  await row.getByRole("button", { name: "Un Spam" }).click();
  await page
    .getByRole("dialog", { name: "Un Spam" })
    .getByRole("button", { name: "Un Spam" })
    .click();
  await expect(row.getByTestId("status")).toHaveText("Public");
  expect(await api.feed(`id=eq.${kudo.id}`)).toHaveLength(1);
});

test("review filters work from the form and an anonymous kudo shows its real sender to the admin", async ({
  page,
  baseURL,
  request,
}) => {
  const api = kudosApi(request);
  const kudo = await api.send("second", "boxes", { nickname: "Bóng Đêm" });
  await asAdmin(page, baseURL!);
  await page.goto("/admin/review");
  await page.getByLabel("Sender").fill("E2E Second");
  await page.getByLabel("Receiver").fill("E2E Vault");
  await page.getByLabel("Status").selectOption("public");
  await page.getByPlaceholder("Search by content").fill(kudo.title);
  await page.getByPlaceholder("Search by content").press("Enter");
  await expect(page).toHaveURL(/sender=E2E\+Second/);
  const row = page.getByRole("row").filter({ hasText: kudo.title });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("E2E Second");
  await expect(row).toContainText("Bóng Đêm");
  await expect(page.getByLabel("Sender")).toHaveValue("E2E Second");

  await page.getByLabel("Sender").fill("Nobody By This Name");
  await page.getByLabel("Sender").press("Enter");
  await expect(page.getByText("No data")).toBeVisible();
});

test("the user list can be searched and a role changed, but not the admin's own", async ({
  page,
  baseURL,
  request,
}) => {
  const api = kudosApi(request);
  const watcher = await api.profile("notify");
  await boxesDb().setRole(watcher.id, "user");
  await asAdmin(page, baseURL!);
  await page.goto("/admin/users");
  await expect(
    page.getByRole("heading", { level: 1, name: "User" }),
  ).toBeVisible();
  await page.getByPlaceholder("Search").fill("E2E Watcher");
  await page.getByPlaceholder("Search").press("Enter");
  await expect(page).toHaveURL(/q=E2E\+Watcher/);
  const row = page.getByRole("row").filter({ hasText: "E2E Watcher" });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("e2e.watcher@example.com");
  await expect(row.getByTestId("role")).toHaveText("User");

  await row.getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Make Admin" }).click();
  await expect(row.getByTestId("role")).toHaveText("Admin");
  await page.goto("/admin/users?role=admin&q=E2E+Watcher");
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Make User" }).click();
  await expect(page.getByText("No data")).toBeVisible();

  await page.goto("/admin/users?q=E2E+Admin");
  const mine = page.getByRole("row").filter({ hasText: "E2E Admin" });
  await expect(mine.getByTestId("role")).toHaveText("Admin");
  await expect(mine.getByRole("button", { name: "Actions" })).toHaveCount(0);
  const refused = await api.call("admin", "set_user_role", {
    p_user: (await api.profile("admin")).id,
    p_role: "user",
  });
  expect(refused.ok()).toBe(false);
});

test("campaigns can be added, edited and deleted, with the rules explained", async ({
  page,
  baseURL,
}) => {
  const name = `E2E ${randomUUID().slice(0, 8)}`;
  await boxesDb().clearCampaigns("E2E ");
  await asAdmin(page, baseURL!);
  await page.goto("/admin/settings");
  await expect(
    page.getByRole("heading", { level: 1, name: "Setting" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Add Campaign" }).click();
  const form = page.getByRole("dialog", { name: "Add Campaign" });
  await form.getByRole("button", { name: "Add Campaign" }).click();
  await expect(form.getByRole("alert")).toContainText("Campaign Name");
  await form.getByLabel("Campaign Name").fill(name);
  await form.getByLabel("Start Date").fill("2090-03-02T00:00");
  await form.getByLabel("End Date").fill("2090-03-01T00:00");
  await form.getByRole("button", { name: "Add Campaign" }).click();
  await expect(form.getByRole("alert")).toContainText(
    "End Date must be after Start Date",
  );
  await form.getByLabel("End Date").fill("2090-03-02T23:59");
  await form.getByRole("button", { name: "Add Campaign" }).click();
  await expect(form).toBeHidden();

  const row = page.getByRole("row").filter({ hasText: name });
  await expect(row).toContainText("02/03/2090 - 00:00");
  await expect(row).toContainText("02/03/2090 - 23:59");

  await page.getByRole("button", { name: "Add Campaign" }).click();
  await form.getByLabel("Campaign Name").fill(`${name} clash`);
  await form.getByLabel("Start Date").fill("2090-03-02T12:00");
  await form.getByLabel("End Date").fill("2090-03-03T12:00");
  await form.getByRole("button", { name: "Add Campaign" }).click();
  await expect(form.getByRole("alert")).toContainText("overlaps");
  await form.getByRole("button", { name: "Cancel" }).click();

  await row.getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const edit = page.getByRole("dialog", { name: "Edit Campaign" });
  await expect(edit.getByLabel("Campaign Name")).toHaveValue(name);
  await expect(edit.getByLabel("Start Date")).toHaveValue("2090-03-02T00:00");
  await edit.getByLabel("Campaign Name").fill(`${name} v2`);
  await edit.getByRole("button", { name: "Save Campaign" }).click();
  await expect(edit).toBeHidden();
  const renamed = page.getByRole("row").filter({ hasText: `${name} v2` });
  await expect(renamed).toHaveCount(1);

  await renamed.getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  const confirm = page.getByRole("dialog");
  await expect(confirm).toContainText(
    `Bạn có chắc chắn muốn xoá campaign ${name} v2`,
  );
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(renamed).toHaveCount(1);
  await renamed.getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(renamed).toHaveCount(0);

  const past = page.getByRole("row").filter({ hasText: "Ngày x2 tim" });
  await expect(past.getByRole("button", { name: "Actions" })).toHaveCount(0);
});

test("exports download a CSV that matches the filtered table", async ({
  page,
  baseURL,
  request,
}) => {
  const api = kudosApi(request);
  const kudo = await api.send("second", "boxes", {
    body: 'He said "hi", twice',
  });
  await asAdmin(page, baseURL!);

  await page.goto("/admin/users?q=E2E+Watcher");
  const [users] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Export" }).click(),
  ]);
  expect(users.suggestedFilename()).toMatch(/^users-.*\.csv$/);
  const usersCsv = (await (await users.createReadStream()).toArray())
    .map(String)
    .join("");
  expect(usersCsv.startsWith(BOM)).toBe(true);
  const userLines = usersCsv.trim().split("\r\n");
  expect(userLines).toHaveLength(2);
  expect(userLines[0]).toContain("Email");
  expect(userLines[1]).toContain("E2E Watcher,e2e.watcher@example.com");

  await page.goto(`/admin/review?q=${encodeURIComponent(kudo.title)}`);
  const [review] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Export" }).click(),
  ]);
  const reviewCsv = (await (await review.createReadStream()).toArray())
    .map(String)
    .join("");
  expect(reviewCsv.trim().split("\r\n")).toHaveLength(2);
  expect(reviewCsv).toContain(kudo.title);
  expect(reviewCsv).toContain('"He said ""hi"", twice"');

  await page.goto("/admin?from=2001-01-01&to=2001-01-02");
  const [overview] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Export" }).click(),
  ]);
  const overviewCsv = (await (await overview.createReadStream()).toArray())
    .map(String)
    .join("");
  expect(overviewCsv.split("\r\n")[1]).toMatch(/^1,All,\d+,0,0,0,0$/);
});

test("admin pages do not scroll sideways on small screens and the row menu stays on screen", async ({
  page,
  baseURL,
}) => {
  await asAdmin(page, baseURL!);
  for (const width of [768, 375]) {
    await page.setViewportSize({ width, height: 812 });
    for (const path of [
      "/admin",
      "/admin/review",
      "/admin/users",
      "/admin/settings",
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoSidewaysOverflow(page);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(1);
    }
  }
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto("/admin/users");
  const trigger = page.getByRole("button", { name: "Actions" }).last();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.mouse.wheel(0, 100000);
  await trigger.click();
  await expect(page.getByRole("menuitem").first()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("a page past the end goes back to the first page with the same filters", async ({
  page,
  baseURL,
}) => {
  await asAdmin(page, baseURL!);
  await page.goto("/admin/users?q=E2E+Watcher&page=7");
  await expect(page).toHaveURL(/\/admin\/users\?q=E2E\+Watcher$/);
  await expect(
    page.getByRole("row").filter({ hasText: "E2E Watcher" }),
  ).toHaveCount(1);
  await page.goto("/admin/review?status=spam&q=no-such-kudo-anywhere&page=3");
  await expect(page).toHaveURL(/status=spam&q=no-such-kudo-anywhere$/);
  await expect(page.getByText("No data")).toBeVisible();
});
