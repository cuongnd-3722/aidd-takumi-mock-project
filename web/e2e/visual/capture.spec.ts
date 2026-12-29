import { test } from "@playwright/test";
import { signInForE2e } from "../support/session-cookie";

const OUT = process.env.VISUAL_OUT;

const shots = [
  { name: "login", path: "/login", width: 1440, height: 1024, signedIn: false },
  { name: "homepage", path: "/", width: 1512, height: 982, signedIn: true },
  { name: "awards", path: "/awards", width: 1440, height: 900, signedIn: true },
  { name: "homepage-768", path: "/", width: 768, height: 1024, signedIn: true },
  { name: "awards-768", path: "/awards", width: 768, height: 1024, signedIn: true },
  { name: "login-375", path: "/login", width: 375, height: 812, signedIn: false },
  { name: "homepage-375", path: "/", width: 375, height: 812, signedIn: true },
  { name: "awards-375", path: "/awards", width: 375, height: 812, signedIn: true },
];

test.skip(!OUT, "set VISUAL_OUT to a folder to capture comparison screenshots");

for (const shot of shots) {
  test(`capture ${shot.name}`, async ({ page, context, baseURL }) => {
    if (shot.signedIn) {
      await signInForE2e(context, baseURL!);
    }
    await page.setViewportSize({ width: shot.width, height: shot.height });
    await page.goto(shot.path);
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${OUT}/${shot.name}.png`, fullPage: true });
  });
}
