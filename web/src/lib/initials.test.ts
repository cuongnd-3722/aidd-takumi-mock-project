import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it("takes the first letters of the first and last words", () => {
    expect(initials("Nguyễn Minh Anh")).toBe("NA");
    expect(initials("  trần   quốc bảo ")).toBe("TB");
  });

  it("uses one letter for a single word", () => {
    expect(initials("Doraemon")).toBe("D");
  });

  it("keeps accented letters whole", () => {
    expect(initials("Đặng Ngọc Ánh")).toBe("ĐÁ");
  });

  it("falls back to a question mark for an empty name", () => {
    expect(initials("   ")).toBe("?");
  });
});
