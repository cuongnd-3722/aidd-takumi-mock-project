export type GuardDecision =
  | { action: "allow" }
  | { action: "redirect"; to: "/login" | "/" };

const LOGIN_PATH = "/login";
const AUTH_CALLBACK_PATH = "/auth/callback";

export function decideRoute(pathname: string, isAuthenticated: boolean): GuardDecision {
  if (pathname === AUTH_CALLBACK_PATH) {
    return { action: "allow" };
  }
  if (pathname === LOGIN_PATH) {
    return isAuthenticated ? { action: "redirect", to: "/" } : { action: "allow" };
  }
  return isAuthenticated ? { action: "allow" } : { action: "redirect", to: LOGIN_PATH };
}
