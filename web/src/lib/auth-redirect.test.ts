import { describe, expect, it } from "vitest";
import { decideRoute } from "./auth-redirect";

describe("decideRoute", () => {
  it.each(["/", "/awards", "/awards/anything", "/unknown"])(
    "sends an anonymous visitor on %s to the login page",
    (pathname) => {
      expect(decideRoute(pathname, false)).toEqual({
        action: "redirect",
        to: "/login",
      });
    },
  );

  it.each(["/", "/awards"])("lets a signed-in user open %s", (pathname) => {
    expect(decideRoute(pathname, true)).toEqual({ action: "allow" });
  });

  it("lets an anonymous visitor open the login page", () => {
    expect(decideRoute("/login", false)).toEqual({ action: "allow" });
  });

  it("sends a signed-in user away from the login page to the homepage", () => {
    expect(decideRoute("/login", true)).toEqual({
      action: "redirect",
      to: "/",
    });
  });

  it.each([true, false])(
    "never guards the sign-in callback (authenticated=%s)",
    (isAuthenticated) => {
      expect(decideRoute("/auth/callback", isAuthenticated)).toEqual({
        action: "allow",
      });
    },
  );

  it.each([true, false])(
    "leaves the development sign-in to its own route (authenticated=%s)",
    (isAuthenticated) => {
      expect(decideRoute("/auth/dev-login", isAuthenticated)).toEqual({
        action: "allow",
      });
    },
  );

  it("guards paths that only look like the sign-in callback", () => {
    expect(decideRoute("/auth/callback/extra", false)).toEqual({
      action: "redirect",
      to: "/login",
    });
    expect(decideRoute("/auth", false)).toEqual({
      action: "redirect",
      to: "/login",
    });
    expect(decideRoute("/api/auth/session", false)).toEqual({
      action: "redirect",
      to: "/login",
    });
  });

  it("does not treat a look-alike path as the login page", () => {
    expect(decideRoute("/login-help", false)).toEqual({
      action: "redirect",
      to: "/login",
    });
  });

  describe("with the prelaunch lock", () => {
    it.each(["/", "/kudos", "/awards/anything", "/admin/users", "/standards"])(
      "sends a locked user on %s to the countdown",
      (pathname) => {
        expect(decideRoute(pathname, true, true)).toEqual({
          action: "redirect",
          to: "/prelaunch",
        });
      },
    );

    it("lets a locked user stay on the countdown", () => {
      expect(decideRoute("/prelaunch", true, true)).toEqual({
        action: "allow",
      });
    });

    it("sends a locked user from the login page straight to the countdown", () => {
      expect(decideRoute("/login", true, true)).toEqual({
        action: "redirect",
        to: "/prelaunch",
      });
    });

    it("moves on from the countdown once the event is open", () => {
      expect(decideRoute("/prelaunch", true, false)).toEqual({
        action: "redirect",
        to: "/",
      });
      expect(decideRoute("/prelaunch", true)).toEqual({
        action: "redirect",
        to: "/",
      });
    });

    it.each([true, false])(
      "still asks a signed-out visitor to sign in (locked=%s)",
      (isLocked) => {
        expect(decideRoute("/prelaunch", false, isLocked)).toEqual({
          action: "redirect",
          to: "/login",
        });
        expect(decideRoute("/kudos", false, isLocked)).toEqual({
          action: "redirect",
          to: "/login",
        });
        expect(decideRoute("/login", false, isLocked)).toEqual({
          action: "allow",
        });
      },
    );

    it.each(["/auth/callback", "/auth/dev-login"])(
      "never blocks %s",
      (pathname) => {
        expect(decideRoute(pathname, true, true)).toEqual({ action: "allow" });
      },
    );
  });
});
