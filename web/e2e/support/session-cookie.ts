import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContext } from "@playwright/test";

export const E2E_USER_EMAIL = "e2e.sunner@example.com";
export const E2E_SECOND_EMAIL = "e2e.second@example.com";
export const E2E_BOXES_EMAIL = "e2e.boxes@example.com";
export const E2E_NOTIFY_EMAIL = "e2e.watcher@example.com";
export const E2E_ADMIN_EMAIL = "e2e.admin@example.com";
export const SESSION_FILE = join(__dirname, "..", "..", ".e2e-session.json");

export type SessionCookie = { name: string; value: string };
export type SessionFile = Record<"shared" | "disposable" | "second" | "admin" | "boxes" | "notify", SessionCookie[]>;

export function readSessions(): SessionFile {
  return JSON.parse(readFileSync(SESSION_FILE, "utf8"));
}

export async function signInForE2e(
  context: BrowserContext,
  baseURL: string,
  session: keyof SessionFile = "shared",
): Promise<void> {
  await context.addCookies(
    readSessions()[session].map(({ name, value }) => ({ name, value, url: baseURL, sameSite: "Lax" as const })),
  );
}

export function apiHeaders(session: keyof SessionFile, publishableKey: string): Record<string, string> {
  const cookie = readSessions()[session].map((part) => part.value).join("");
  const token = JSON.parse(Buffer.from(cookie.replace(/^base64-/, ""), "base64url").toString()).access_token as string;
  return { apikey: publishableKey, Authorization: `Bearer ${token}` };
}
