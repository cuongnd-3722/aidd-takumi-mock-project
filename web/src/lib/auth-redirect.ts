export type GuardDecision =
  | { action: "allow" }
  | { action: "redirect"; to: "/login" | "/" };

const LOGIN_PATH = "/login";
const SELF_GUARDED_PATHS = ["/auth/callback", "/auth/dev-login"];

export function decideRoute(pathname: string, isAuthenticated: boolean): GuardDecision {
  if (SELF_GUARDED_PATHS.includes(pathname)) {
    return { action: "allow" };
  }
  if (pathname === LOGIN_PATH) {
    return isAuthenticated ? { action: "redirect", to: "/" } : { action: "allow" };
  }
  return isAuthenticated ? { action: "allow" } : { action: "redirect", to: LOGIN_PATH };
}
