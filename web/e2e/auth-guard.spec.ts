import { expect, test } from "@playwright/test";
import { readSessions, signInForE2e } from "./support/session-cookie";
import { localSupabase } from "./support/supabase-local";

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
  const [{ name }] = readSessions().shared;
  await context.addCookies([{ name, value: "base64-bm90LWEtcmVhbC10b2tlbg", url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/awards");
  await expect(page).toHaveURL(/\/login$/);
});

test("no page ships protected award content to anonymous visitors", async ({ request }) => {
  for (const path of ["/login", "/", "/awards"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    const body = await response.text();
    expect(response.status(), path).toBe(path === "/login" ? 200 : 307);
    expect(body).not.toContain("15.000.000");
    expect(body).not.toContain("Âu Cơ Art Center");
    expect(body).not.toContain("Top Project Leader");
  }
});

test("the sign-in callback sends a visitor without a valid code back to login with an error", async ({ page }) => {
  for (const path of ["/auth/callback", "/auth/callback?code=not-a-real-code"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?error=callback$/);
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  }
});

test("the sign-in callback keeps the visitor on the host they came from", async ({ request, baseURL }) => {
  const sameAppOtherHost = baseURL!.replace("localhost", "127.0.0.1");
  const response = await request.get(`${sameAppOtherHost}/auth/callback`, { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(new URL(response.headers().location, sameAppOtherHost).href).toBe(`${sameAppOtherHost}/login?error=callback`);
});

test("nobody can create an account with an email and password", async ({ request }) => {
  const { url, publishableKey } = localSupabase();
  const response = await request.post(`${url}/auth/v1/signup`, {
    headers: { apikey: publishableKey, "Content-Type": "application/json" },
    data: { email: "e2e.signup-probe@example.com", password: "probe-" + Date.now() + "-Aa1!" },
  });
  expect(response.status()).toBe(403);
  expect(JSON.stringify(await response.json())).not.toContain("access_token");
});

test("award data cannot be read from the database without signing in", async ({ request }) => {
  const { url, publishableKey } = localSupabase();
  for (const table of ["awards", "award_translations", "event_settings"]) {
    const response = await request.get(`${url}/rest/v1/${table}?select=*`, {
      headers: { apikey: publishableKey, Authorization: `Bearer ${publishableKey}` },
    });
    expect(response.status(), table).toBe(401);
    expect((await response.json()).code, table).toBe("42501");
  }
});

test("a signed-in user can read awards but cannot change them", async ({ request }) => {
  const { url, publishableKey } = localSupabase();
  const token = JSON.parse(
    Buffer.from(readSessions().shared.map((cookie) => cookie.value).join("").replace(/^base64-/, ""), "base64url").toString(),
  ).access_token;
  const headers = { apikey: publishableKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const awards = `${url}/rest/v1/awards`;

  const read = await request.get(`${awards}?select=slug&order=sort_order`, { headers });
  expect(((await read.json()) as { slug: string }[]).map((award) => award.slug)).toHaveLength(6);

  const attempts = [
    await request.patch(`${awards}?slug=eq.mvp`, { headers, data: { quantity: 99 } }),
    await request.delete(`${awards}?slug=eq.mvp`, { headers }),
    await request.post(awards, {
      headers,
      data: { slug: "extra", sort_order: 9, image_path: "/x.png", quantity: 1, prize_primary_vnd: 1 },
    }),
  ];
  for (const attempt of attempts) {
    expect(attempt.status()).toBe(403);
    expect((await attempt.json()).code).toBe("42501");
  }
  const after = await request.get(`${awards}?select=slug,quantity&order=sort_order`, { headers });
  const rows = (await after.json()) as { slug: string; quantity: number }[];
  expect(rows).toHaveLength(6);
  expect(rows.at(-1)).toEqual({ slug: "mvp", quantity: 1 });
});

test("the development sign-in does not exist unless a dev user is configured", async ({ request }) => {
  const response = await request.get("/auth/dev-login", { maxRedirects: 0 });
  expect(response.status()).toBe(404);
});

test("each signed-in person gets their own profile and cannot promote themselves", async ({ request }) => {
  const { url, publishableKey } = localSupabase();
  const sessions = readSessions();
  const profileOf = async (session: "shared" | "second" | "admin") => {
    const token = JSON.parse(
      Buffer.from(sessions[session].map((cookie) => cookie.value).join("").replace(/^base64-/, ""), "base64url").toString(),
    ).access_token;
    const headers = { apikey: publishableKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const response = await request.post(`${url}/rest/v1/rpc/my_profile`, { headers, data: {} });
    const [profile] = (await response.json()) as { id: string; email: string; role: string; last_login_at: string | null }[];
    return { profile, headers };
  };

  const user = await profileOf("shared");
  const second = await profileOf("second");
  const admin = await profileOf("admin");
  expect([user.profile.email, second.profile.email, admin.profile.email]).toEqual([
    "e2e.sunner@example.com",
    "e2e.second@example.com",
    "e2e.admin@example.com",
  ]);
  expect([user.profile.role, second.profile.role, admin.profile.role]).toEqual(["user", "user", "admin"]);

  const promote = await request.patch(`${url}/rest/v1/profiles?id=eq.${user.profile.id}`, {
    headers: user.headers,
    data: { role: "admin" },
  });
  expect(promote.status()).toBe(403);
  expect((await profileOf("shared")).profile.role).toBe("user");
});
