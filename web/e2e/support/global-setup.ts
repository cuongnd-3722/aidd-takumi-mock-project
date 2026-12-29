import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { E2E_USER_EMAIL, SESSION_FILE, type SessionCookie, type SessionFile } from "./session-cookie";
import { localSupabase, readLocalStatus } from "./supabase-local";

async function mintSession(url: string, publishableKey: string, password: string): Promise<SessionCookie[]> {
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
  const { error } = await client.auth.signInWithPassword({ email: E2E_USER_EMAIL, password });
  if (error) {
    throw new Error(`E2E sign-in failed: ${error.message}`);
  }
  return [...jar].filter(([, value]) => value !== "").map(([name, value]) => ({ name, value }));
}

export default async function globalSetup(): Promise<void> {
  const { url, publishableKey } = localSupabase();
  const { secretKey } = readLocalStatus();
  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: existing, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) {
    throw new Error(`Could not reach local Supabase Auth: ${listError.message}`);
  }
  for (const user of existing.users.filter((candidate) => candidate.email?.startsWith("e2e."))) {
    await admin.auth.admin.deleteUser(user.id);
  }
  const password = randomBytes(24).toString("base64url");
  const { error: createError } = await admin.auth.admin.createUser({
    email: E2E_USER_EMAIL,
    password,
    email_confirm: true,
  });
  if (createError) {
    throw new Error(`Could not create the E2E user: ${createError.message}`);
  }

  const sessions: SessionFile = {
    shared: await mintSession(url, publishableKey, password),
    disposable: await mintSession(url, publishableKey, password),
  };
  writeFileSync(SESSION_FILE, JSON.stringify(sessions), { mode: 0o600 });
}
