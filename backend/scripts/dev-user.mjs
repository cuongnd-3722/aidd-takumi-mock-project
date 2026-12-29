import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EMAIL = "dev.sunner@example.com";
const backendDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = join(backendDir, "..", "web", ".env.local");

const output = execFileSync("npx", ["supabase", "status", "-o", "json"], { cwd: backendDir, encoding: "utf8" });
const status = JSON.parse(output.slice(output.indexOf("{")));
if (!["127.0.0.1", "localhost"].includes(new URL(status.API_URL).hostname)) {
  throw new Error("dev-user only works against the local Supabase stack.");
}

const admin = `${status.API_URL}/auth/v1/admin/users`;
const headers = {
  apikey: status.SECRET_KEY,
  Authorization: `Bearer ${status.SECRET_KEY}`,
  "Content-Type": "application/json",
};
const password = randomBytes(24).toString("base64url");

const list = await fetch(`${admin}?per_page=1000`, { headers });
if (!list.ok) {
  throw new Error(`Could not list users: ${list.status}`);
}
const existing = (await list.json()).users.find((user) => user.email === EMAIL);
const saved = existing
  ? await fetch(`${admin}/${existing.id}`, { method: "PUT", headers, body: JSON.stringify({ password }) })
  : await fetch(admin, { method: "POST", headers, body: JSON.stringify({ email: EMAIL, password, email_confirm: true }) });
if (!saved.ok) {
  throw new Error(`Could not save the dev user: ${saved.status}`);
}

const kept = existsSync(envFile)
  ? readFileSync(envFile, "utf8").split("\n").filter((line) => line && !line.startsWith("DEV_LOGIN_"))
  : [`SUPABASE_URL=${status.API_URL}`, `SUPABASE_PUBLISHABLE_KEY=${status.PUBLISHABLE_KEY}`];
writeFileSync(envFile, [...kept, `DEV_LOGIN_EMAIL=${EMAIL}`, `DEV_LOGIN_PASSWORD=${password}`, ""].join("\n"), { mode: 0o600 });

console.log(`Dev user ${EMAIL} is ready. Restart the web app, then open http://localhost:3000/auth/dev-login`);
