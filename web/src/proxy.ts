import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decideRoute } from "@/lib/auth-redirect";
import { SESSION_COOKIE_OPTIONS, supabaseConfig } from "@/server/supabase";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseConfig();
  const cacheHeaders: Record<string, string> = {};
  const supabase = createServerClient(url, key, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        Object.assign(cacheHeaders, headers);
        for (const [name, value] of Object.entries(cacheHeaders)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims);
  let isLocked = false;
  if (isAuthenticated) {
    const gate = await supabase.rpc("event_locked");
    if (gate.error) {
      console.error("event_locked failed:", gate.error.message);
    }
    isLocked = gate.data === true;
  }
  const decision = decideRoute(
    request.nextUrl.pathname,
    isAuthenticated,
    isLocked,
  );
  if (decision.action === "allow") {
    return response;
  }
  const redirectResponse = NextResponse.redirect(
    new URL(decision.to, request.nextUrl.origin),
  );
  for (const cookie of response.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }
  for (const [name, value] of Object.entries(cacheHeaders)) {
    redirectResponse.headers.set(name, value);
  }
  return redirectResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|assets/).*)"],
};
