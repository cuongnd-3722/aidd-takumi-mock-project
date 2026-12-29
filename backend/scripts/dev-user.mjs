import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EMAIL = "sunner02@example.com";
const ADMIN_EMAIL = "sunner01@example.com";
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
const samples = (await list.json()).users.filter((user) => /^sunner\d+@example\.com$/.test(user.email ?? ""));
if (samples.length === 0) {
  throw new Error("No sample users found. Run `npm run reset` first.");
}
for (const user of samples) {
  const saved = await fetch(`${admin}/${user.id}`, { method: "PUT", headers, body: JSON.stringify({ password }) });
  if (!saved.ok) {
    throw new Error(`Could not set the password of ${user.email}: ${saved.status}`);
  }
}

const kept = existsSync(envFile)
  ? readFileSync(envFile, "utf8").split("\n").filter((line) => line && !line.startsWith("DEV_LOGIN_"))
  : [`SUPABASE_URL=${status.API_URL}`, `SUPABASE_PUBLISHABLE_KEY=${status.PUBLISHABLE_KEY}`];
writeFileSync(envFile, [...kept, `DEV_LOGIN_EMAIL=${EMAIL}`, `DEV_LOGIN_PASSWORD=${password}`, ""].join("\n"), { mode: 0o600 });

console.log(
  `${samples.length} sample users are ready. Restart the web app, then open:\n` +
    `  http://localhost:3000/auth/dev-login                      (${EMAIL})\n` +
    `  http://localhost:3000/auth/dev-login?as=${ADMIN_EMAIL}  (admin)\n` +
    `  http://localhost:3000/auth/dev-login?as=sunnerNN@example.com for anyone else (01-${String(samples.length).padStart(2, "0")})`,
);
