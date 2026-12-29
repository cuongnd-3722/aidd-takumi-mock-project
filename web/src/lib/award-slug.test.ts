import { describe, expect, it } from "vitest";
import { AWARD_SLUGS, resolveAwardSlug } from "./award-slug";

describe("resolveAwardSlug", () => {
  it.each(AWARD_SLUGS)("resolves #%s to itself", (slug) => {
    expect(resolveAwardSlug(`#${slug}`)).toBe(slug);
  });

  it("accepts a slug without the leading hash", () => {
    expect(resolveAwardSlug("best-manager")).toBe("best-manager");
  });

  it.each(["", "#", "#abc", "#MVP", "#mvp ", "#top-talent/extra", "##mvp"])(
    "falls back to top-talent for %j",
    (hash) => {
      expect(resolveAwardSlug(hash)).toBe("top-talent");
    },
  );

  it("lists the six awards in display order", () => {
    expect(AWARD_SLUGS).toEqual([
      "top-talent",
      "top-project",
      "top-project-leader",
      "best-manager",
      "signature-2025-creator",
      "mvp",
    ]);
  });
});
