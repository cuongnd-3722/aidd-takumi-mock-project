import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { E2E_ADMIN_EMAIL, E2E_BOXES_EMAIL, E2E_NOTIFY_EMAIL, E2E_SECOND_EMAIL, E2E_USER_EMAIL, SESSION_FILE, type SessionCookie, type SessionFile } from "./session-cookie";
import { localSupabase, readLocalStatus } from "./supabase-local";

async function mintSession(url: string, publishableKey: string, email: string, password: string): Promise<SessionCookie[]> {
  const jar = new Map<string, string>();
  const client = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (cookiesToSet) => {
        for (const { name, value } of cookiesToSet) {
          jar.set(name, value);
        }
      },
    },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(`E2E sign-in failed: ${error.message}`);
  }
  return [...jar].filter(([, value]) => value !== "").map(([name, value]) => ({ name, value }));
}

export default async function globalSetup(): Promise<void> {
  const { url, publishableKey } = localSupabase();
  const { secretKey } = readLocalStatus();
  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const { error: lockError } = await admin.from("event_settings").update({ opens_at: null }).eq("id", true);
  if (lockError) {
    throw new Error(`Could not clear the prelaunch lock: ${lockError.message}`);
  }

  const { data: existing, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) {
    throw new Error(`Could not reach local Supabase Auth: ${listError.message}`);
  }
  for (const user of existing.users.filter((candidate) => candidate.email?.startsWith("e2e."))) {
    await admin.auth.admin.deleteUser(user.id);
  }
  const password = randomBytes(24).toString("base64url");
  for (const [email, name] of [
    [E2E_USER_EMAIL, "E2E Sunner"],
    [E2E_SECOND_EMAIL, "E2E Second"],
    [E2E_ADMIN_EMAIL, "E2E Admin"],
    [E2E_BOXES_EMAIL, "E2E Vault"],
    [E2E_NOTIFY_EMAIL, "E2E Watcher"],
  ]) {
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name },
    });
    if (error) {
      throw new Error(`Could not create ${email}: ${error.message}`);
    }
  }
  const { error: roleError } = await admin.from("profiles").update({ role: "admin" }).eq("email", E2E_ADMIN_EMAIL);
  if (roleError) {
    throw new Error(`Could not make the E2E admin: ${roleError.message}`);
  }

  const sessions: SessionFile = {
    shared: await mintSession(url, publishableKey, E2E_USER_EMAIL, password),
    disposable: await mintSession(url, publishableKey, E2E_USER_EMAIL, password),
    second: await mintSession(url, publishableKey, E2E_SECOND_EMAIL, password),
    admin: await mintSession(url, publishableKey, E2E_ADMIN_EMAIL, password),
    boxes: await mintSession(url, publishableKey, E2E_BOXES_EMAIL, password),
    notify: await mintSession(url, publishableKey, E2E_NOTIFY_EMAIL, password),
  };
  writeFileSync(SESSION_FILE, JSON.stringify(sessions), { mode: 0o600 });
}
