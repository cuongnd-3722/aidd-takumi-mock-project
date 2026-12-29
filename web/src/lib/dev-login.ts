export type DevLogin = { email: string; password: string };

const LOCAL_HOSTS = ["127.0.0.1", "localhost"];
const SAMPLE_USER = /^[a-z0-9.]+@example\.com$/;

export function devLogin(env: Record<string, string | undefined>, requestedEmail?: string | null): DevLogin | null {
  const { NODE_ENV, SUPABASE_URL, DEV_LOGIN_EMAIL, DEV_LOGIN_PASSWORD: password } = env;
  if (NODE_ENV !== "development" || !SUPABASE_URL || !URL.canParse(SUPABASE_URL) || !DEV_LOGIN_EMAIL || !password) {
    return null;
  }
  if (!LOCAL_HOSTS.includes(new URL(SUPABASE_URL).hostname)) {
    return null;
  }
  const email = requestedEmail && SAMPLE_USER.test(requestedEmail) ? requestedEmail : DEV_LOGIN_EMAIL;
  return { email, password };
}
