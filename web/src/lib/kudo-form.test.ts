import { describe, expect, it } from "vitest";
import {
  checkImageFile,
  formatCounter,
  alertFor,
  invalidFields,
  searchPattern,
  sendErrorOf,
  textLength,
  toggleHashtag,
  validateLink,
  type KudoDraft,
} from "./kudo-form";

const complete: KudoDraft = {
  recipientId: "u2",
  title: "IDOL",
  bodyText: "Thanks",
  hashtagIds: [1],
  imageCount: 0,
  isAnonymous: false,
  nickname: "",
};

describe("textLength", () => {
  it("counts visible characters, not bytes or surrounding space", () => {
    expect(textLength("  Cảm ơn 🎉\n")).toBe(8);
    expect(textLength("\u200B \n\t")).toBe(0);
  });
});

describe("invalidFields", () => {
  it("accepts a complete draft", () => {
    expect(invalidFields(complete)).toEqual([]);
  });

  it("lists every missing required field in form order", () => {
    expect(invalidFields({ ...complete, recipientId: null, title: " ", bodyText: "\n", hashtagIds: [] })).toEqual([
      "recipient",
      "title",
      "body",
      "hashtags",
    ]);
  });

  it("enforces the limits", () => {
    expect(invalidFields({ ...complete, title: "a".repeat(101) })).toEqual(["title"]);
    expect(invalidFields({ ...complete, title: "a".repeat(100) })).toEqual([]);
    expect(invalidFields({ ...complete, bodyText: "a".repeat(1001) })).toEqual(["body"]);
    expect(invalidFields({ ...complete, bodyText: "a".repeat(1000) })).toEqual([]);
    expect(invalidFields({ ...complete, hashtagIds: [1, 2, 3, 4, 5, 6] })).toEqual(["hashtags"]);
    expect(invalidFields({ ...complete, imageCount: 6 })).toEqual(["images"]);
    expect(invalidFields({ ...complete, imageCount: 5 })).toEqual([]);
  });

  it("needs a nickname only for an anonymous kudo", () => {
    expect(invalidFields({ ...complete, isAnonymous: true, nickname: " " })).toEqual(["nickname"]);
    expect(invalidFields({ ...complete, isAnonymous: true, nickname: "n".repeat(51) })).toEqual(["nickname"]);
    expect(invalidFields({ ...complete, isAnonymous: true, nickname: "Doraemon" })).toEqual([]);
    expect(invalidFields({ ...complete, isAnonymous: false, nickname: "n".repeat(51) })).toEqual([]);
  });
});

describe("alertFor", () => {
  it("says nothing when the draft is complete", () => {
    expect(alertFor([], "Thanks")).toBeNull();
  });

  it("asks for the three required parts when any of them is empty", () => {
    expect(alertFor(["recipient", "title", "body", "hashtags"], "")).toBe("missing");
    expect(alertFor(["hashtags"], "Thanks")).toBe("missing");
    expect(alertFor(["body"], " \n")).toBe("missing");
  });

  it("names the one specific problem otherwise", () => {
    expect(alertFor(["title"], "Thanks")).toBe("title");
    expect(alertFor(["body"], "a".repeat(1001))).toBe("body");
    expect(alertFor(["title", "nickname"], "Thanks")).toBe("title");
    expect(alertFor(["nickname"], "Thanks")).toBe("nickname");
    expect(alertFor(["images"], "Thanks")).toBe("images");
  });
});

describe("toggleHashtag", () => {
  it("adds and removes", () => {
    expect(toggleHashtag([1], 2)).toEqual([1, 2]);
    expect(toggleHashtag([1, 2], 1)).toEqual([2]);
  });

  it("refuses a sixth hashtag but still lets one go", () => {
    expect(toggleHashtag([1, 2, 3, 4, 5], 6)).toEqual([1, 2, 3, 4, 5]);
    expect(toggleHashtag([1, 2, 3, 4, 5], 5)).toEqual([1, 2, 3, 4]);
  });
});

describe("formatCounter", () => {
  it("prints the count against 1.000", () => {
    expect(formatCounter(0)).toBe("0/1.000");
    expect(formatCounter(1000)).toBe("1.000/1.000");
    expect(formatCounter(1234)).toBe("1.234/1.000");
  });
});

describe("validateLink", () => {
  it("accepts text with an http or https address", () => {
    expect(validateLink({ text: "Sun*", url: "https://sun-asterisk.com" })).toEqual({});
    expect(validateLink({ text: "a", url: "http://a.vn" })).toEqual({});
  });

  it("requires both fields", () => {
    expect(validateLink({ text: "  ", url: " " })).toEqual({ text: "required", url: "required" });
  });

  it("limits the text to 100 characters", () => {
    expect(validateLink({ text: "a".repeat(101), url: "https://a.vn" })).toEqual({ text: "tooLong" });
  });

  it.each(["javascript:alert(1)", "ftp://a.vn", "sun-asterisk.com", "http://", "https:foo.vn", "https://" + "a".repeat(2048)])(
    "rejects an address that is not a usable web link (%s)",
    (url) => {
      expect(validateLink({ text: "a", url })).toEqual({ url: "invalid" });
    },
  );
});

describe("checkImageFile", () => {
  it("accepts JPEG, PNG and WebP up to 5 MB", () => {
    expect(checkImageFile({ type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
    expect(checkImageFile({ type: "image/jpeg", size: 1 })).toBeNull();
    expect(checkImageFile({ type: "image/webp", size: 1 })).toBeNull();
  });

  it("rejects other types and larger files", () => {
    expect(checkImageFile({ type: "image/gif", size: 1 })).toBe("type");
    expect(checkImageFile({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toBe("size");
  });
});

describe("searchPattern", () => {
  it("wraps the trimmed query for a contains search", () => {
    expect(searchPattern("  Dương ")).toBe("%Dương%");
  });

  it("treats wildcard characters as plain text", () => {
    expect(searchPattern("50%_a\\")).toBe("%50\\%\\_a\\\\%");
  });

  it("has nothing to search for an empty query", () => {
    expect(searchPattern("   ")).toBeNull();
  });

  it("caps very long queries", () => {
    expect(searchPattern("a".repeat(200))).toBe(`%${"a".repeat(50)}%`);
  });
});

describe("sendErrorOf", () => {
  it.each([
    ["KUDO_SELF", "recipient"],
    ["KUDO_RECIPIENT", "recipient"],
    ["KUDO_TITLE", "title"],
    ["KUDO_BODY", "body"],
    ["KUDO_HASHTAGS", "hashtags"],
    ["KUDO_IMAGES", "images"],
    ["KUDO_NICKNAME", "nickname"],
    ["NOT_SIGNED_IN", "session"],
    ["connection refused", "unknown"],
    [undefined, "unknown"],
  ] as const)("maps %s to %s", (message, expected) => {
    expect(sendErrorOf(message)).toBe(expected);
  });
});
