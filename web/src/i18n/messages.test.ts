import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import vi from "../../messages/vi.json";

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
});
