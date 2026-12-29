import { execFileSync } from "node:child_process";
import { join } from "node:path";

export type LocalSupabase = { url: string; publishableKey: string };

const BACKEND_DIR = join(__dirname, "..", "..", "..", "backend");
const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

export function readLocalStatus(): LocalSupabase & { secretKey: string } {
  let status: Record<string, string>;
  try {
    const output = execFileSync("npx", ["supabase", "status", "-o", "json"], {
      cwd: BACKEND_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    status = JSON.parse(output.slice(output.indexOf("{")));
  } catch {
    throw new Error("Local Supabase is not running. Start it with `npm start` in backend/ before the E2E tests.");
  }
  return { url: status.API_URL, publishableKey: status.PUBLISHABLE_KEY, secretKey: status.SECRET_KEY };
}

export function localSupabase(): LocalSupabase {
  if (!process.env.E2E_SUPABASE_URL) {
    const { url, publishableKey } = readLocalStatus();
    process.env.E2E_SUPABASE_URL = url;
    process.env.E2E_SUPABASE_PUBLISHABLE_KEY = publishableKey;
  }
  const url = process.env.E2E_SUPABASE_URL!;
  if (!LOCAL_HOSTS.includes(new URL(url).hostname)) {
    throw new Error(`E2E tests only run against local Supabase, not ${new URL(url).hostname}.`);
  }
  return { url, publishableKey: process.env.E2E_SUPABASE_PUBLISHABLE_KEY! };
}
