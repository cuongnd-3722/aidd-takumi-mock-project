export type DevLogin = { email: string; password: string };

const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

export function devLogin(env: Record<string, string | undefined>): DevLogin | null {
  const { NODE_ENV, SUPABASE_URL, DEV_LOGIN_EMAIL: email, DEV_LOGIN_PASSWORD: password } = env;
  if (NODE_ENV !== "development" || !SUPABASE_URL || !URL.canParse(SUPABASE_URL) || !email || !password) {
    return null;
  }
  return LOCAL_HOSTS.includes(new URL(SUPABASE_URL).hostname) ? { email, password } : null;
}
