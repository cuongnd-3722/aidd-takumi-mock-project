import { describe, expect, it } from "vitest";
import { devLogin } from "./dev-login";

const env = {
  NODE_ENV: "development",
  SUPABASE_URL: "http://127.0.0.1:54321",
  DEV_LOGIN_EMAIL: "dev.sunner@example.com",
  DEV_LOGIN_PASSWORD: "local-only",
};

describe("devLogin", () => {
  it("is available in development against local Supabase with a dev user configured", () => {
    expect(devLogin(env)).toEqual({ email: "dev.sunner@example.com", password: "local-only" });
    expect(devLogin({ ...env, SUPABASE_URL: "http://localhost:54321" })).not.toBeNull();
  });

  it.each(["production", "test", undefined])("is off when NODE_ENV is %s", (mode) => {
    expect(devLogin({ ...env, NODE_ENV: mode })).toBeNull();
  });

  it.each(["https://abc.supabase.co", "http://127.0.0.1.evil.test:54321", "not a url", undefined])(
    "is off when Supabase is not local (%s)",
    (url) => {
      expect(devLogin({ ...env, SUPABASE_URL: url })).toBeNull();
    },
  );

  it("is off when the dev user is not fully configured", () => {
    expect(devLogin({ ...env, DEV_LOGIN_EMAIL: undefined })).toBeNull();
    expect(devLogin({ ...env, DEV_LOGIN_PASSWORD: "" })).toBeNull();
  });

  it("signs in as another sample user when asked", () => {
    expect(devLogin(env, "sunner07@example.com")).toEqual({ email: "sunner07@example.com", password: "local-only" });
  });

  it.each(["someone@sun-asterisk.com", "sunner07@example.com.evil.test", "not-an-email", ""])(
    "ignores a requested user that is not a sample user (%s)",
    (requested) => {
      expect(devLogin(env, requested)).toEqual({ email: "dev.sunner@example.com", password: "local-only" });
    },
  );
});
