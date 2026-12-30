export type GuardDecision =
  | { action: "allow" }
  | { action: "redirect"; to: "/login" | "/" | "/prelaunch" };

const LOGIN_PATH = "/login";
const PRELAUNCH_PATH = "/prelaunch";
const SELF_GUARDED_PATHS = ["/auth/callback", "/auth/dev-login"];

export function decideRoute(
  pathname: string,
  isAuthenticated: boolean,
  isLocked = false,
): GuardDecision {
  if (SELF_GUARDED_PATHS.includes(pathname)) {
    return { action: "allow" };
  }
  if (!isAuthenticated) {
    return pathname === LOGIN_PATH
      ? { action: "allow" }
      : { action: "redirect", to: LOGIN_PATH };
  }
  if (isLocked) {
    return pathname === PRELAUNCH_PATH
      ? { action: "allow" }
      : { action: "redirect", to: PRELAUNCH_PATH };
  }
  return pathname === LOGIN_PATH || pathname === PRELAUNCH_PATH
    ? { action: "redirect", to: "/" }
    : { action: "allow" };
}
