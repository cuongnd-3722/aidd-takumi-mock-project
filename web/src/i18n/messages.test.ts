import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import vi from "../../messages/vi.json";
import { AWARDS } from "@/content/awards";
import { AWARD_SLUGS } from "@/lib/award-slug";

type Tree = { [key: string]: string | Tree };

function keyPaths(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : keyPaths(value, `${prefix}${key}.`),
  );
}

describe("messages", () => {
  it("has the same keys in Vietnamese and English", () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(vi).sort());
  });

  it("has no empty string in either language", () => {
    for (const tree of [vi, en] as Tree[]) {
      const empty = keyPaths(tree).filter((path) => {
        const value = path.split(".").reduce<string | Tree>((node, key) => (node as Tree)[key], tree);
        return typeof value === "string" && value.trim() === "";
      });
      expect(empty).toEqual([]);
    }
  });

  it("keeps the brand strings identical in both languages", () => {
    expect(en.login.button).toBe(vi.login.button);
    expect(en.home.comingSoon).toBe("Coming soon");
    expect(vi.home.comingSoon).toBe("Coming soon");
    expect(en.common.nav.awards).toBe("Awards Information");
    expect(vi.common.nav.awards).toBe("Awards Information");
  });

  it("describes every award listed in the content, in order", () => {
    expect(AWARDS.map((award) => award.slug)).toEqual([...AWARD_SLUGS]);
    expect(Object.keys(vi.awards.items)).toEqual([...AWARD_SLUGS]);
    expect(Object.keys(vi.home.cards)).toEqual([...AWARD_SLUGS]);
  });

  it("gives a second prize value only to awards that declare two", () => {
    for (const award of AWARDS) {
      const item = vi.awards.items[award.slug] as Record<string, string>;
      expect("value2Amount" in item).toBe(award.valueCount === 2);
    }
  });

  it("matches the award figures agreed in the clarifications", () => {
    const figures = Object.fromEntries(
      Object.entries(vi.awards.items).map(([slug, item]) => [slug, `${item.quantity} ${item.unit} | ${item.value1Amount}`]),
    );
    expect(figures).toEqual({
      "top-talent": "10 Cá nhân | 7.000.000 VNĐ",
      "top-project": "02 Tập thể | 15.000.000 VNĐ",
      "top-project-leader": "03 Cá nhân | 7.000.000 VNĐ",
      "best-manager": "01 Cá nhân | 10.000.000 VNĐ",
      "signature-2025-creator": "01 Cá nhân hoặc tập thể | 5.000.000 VNĐ",
      mvp: "01 Cá nhân | 15.000.000 VNĐ",
    });
    expect(vi.awards.items["signature-2025-creator"].value2Amount).toBe("8.000.000 VNĐ");
  });
});
