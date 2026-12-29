import { expect, type Page } from "@playwright/test";

export async function expectNoSidewaysOverflow(page: Page): Promise<void> {
  const overflowing = await page.evaluate(() => {
    const scrollsSideways = (element: Element | null): boolean => {
      for (let node = element; node; node = node.parentElement) {
        const overflowX = getComputedStyle(node).overflowX;
        if (overflowX === "auto" || overflowX === "scroll") {
          return true;
        }
      }
      return false;
    };
    return [...document.querySelectorAll("header *, main :is(h1, h2, h3, p, a, button, article, section, dl), footer *")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.right > window.innerWidth + 1 || rect.left < -1) && !scrollsSideways(element);
      })
      .map((element) => `${element.tagName} ${(element.textContent ?? "").trim().slice(0, 40)}`);
  });
  expect(overflowing).toEqual([]);
}
