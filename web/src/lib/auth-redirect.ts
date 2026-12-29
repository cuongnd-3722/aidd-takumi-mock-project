export type GuardDecision =
  | { action: "allow" }
  | { action: "redirect"; to: "/login" | "/" };

const LOGIN_PATH = "/login";
const AUTH_API_PREFIX = "/api/auth/";

export function decideRoute(pathname: string, isAuthenticated: boolean): GuardDecision {
  if (pathname.startsWith(AUTH_API_PREFIX)) {
    return { action: "allow" };
  }
  if (pathname === LOGIN_PATH) {
    return isAuthenticated ? { action: "redirect", to: "/" } : { action: "allow" };
  }
  return isAuthenticated ? { action: "allow" } : { action: "redirect", to: LOGIN_PATH };
}
