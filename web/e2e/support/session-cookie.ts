import type { BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { getE2eAuthSecret } from "./e2e-env";

const SESSION_COOKIE = "authjs.session-token";

export const E2E_USER = {
  name: "E2E Sunner",
  email: "e2e.sunner@example.com",
  picture: null,
  sub: "e2e-user-1",
};

export async function signInForE2e(context: BrowserContext, baseURL: string): Promise<void> {
  const value = await encode({
    token: E2E_USER,
    secret: getE2eAuthSecret(),
    salt: SESSION_COOKIE,
  });
  await context.addCookies([
    { name: SESSION_COOKIE, value, url: baseURL, httpOnly: true, sameSite: "Lax" },
  ]);
}
