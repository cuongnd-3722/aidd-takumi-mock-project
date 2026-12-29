import { describe, expect, it } from "vitest";
import { formatKudoTime, prepareKudoBody, toKudoView, toProfileStatsView, type FeedRow } from "./kudos";

const row: FeedRow = {
  id: "k1",
  status: "public",
  title: "IDOL GIỚI TRẺ",
  body_html: "<p>Thanks</p>",
  body_text: "Thanks",
  is_anonymous: false,
  created_at: "2025-12-26T03:05:00+00:00",
  updated_at: "2025-12-26T03:05:00+00:00",
  is_mine: false,
  sender_id: "u1",
  sender_name: "Nguyễn Minh Anh",
  sender_avatar_url: "https://example.com/a.png",
  sender_department_code: "CEVC1",
  sender_hero_title: "rising",
  sender_star_level: 2,
  recipient_id: "u2",
  recipient_name: "Trần Quốc Bảo",
  recipient_avatar_url: null,
  recipient_department_id: 4,
  recipient_department_code: "CEVC2",
  recipient_hero_title: null,
  recipient_star_level: 0,
  heart_points: 7,
  hearted_by_me: true,
  hashtag_ids: [2, 5],
  hashtag_names: ["Giỏi chuyên môn", "Cống hiến"],
  image_paths: ["a", "b"],
};

describe("formatKudoTime", () => {
  it("prints HH:mm - MM/DD/YYYY in Vietnam time", () => {
    expect(formatKudoTime("2025-12-26T03:05:00+00:00")).toBe("10:05 - 12/26/2025");
  });

  it("rolls the date over at Vietnam midnight", () => {
    expect(formatKudoTime("2025-12-31T17:00:00Z")).toBe("00:00 - 01/01/2026");
  });
});

describe("toKudoView", () => {
  it("maps a named kudo", () => {
    expect(toKudoView(row)).toEqual({
      id: "k1",
      status: "public",
      title: "IDOL GIỚI TRẺ",
      bodyHtml: "<p>Thanks</p>",
      bodyText: "Thanks",
      isAnonymous: false,
      isMine: false,
      isEdited: false,
      sentAt: "10:05 - 12/26/2025",
      sender: { id: "u1", name: "Nguyễn Minh Anh", avatarUrl: "https://example.com/a.png", departmentCode: "CEVC1", heroTitle: "rising", starLevel: 2 },
      recipient: { id: "u2", name: "Trần Quốc Bảo", avatarUrl: null, departmentCode: "CEVC2", heroTitle: null, starLevel: 0 },
      heartPoints: 7,
      heartedByMe: true,
      hashtags: [
        { id: 2, name: "Giỏi chuyên môn" },
        { id: 5, name: "Cống hiến" },
      ],
      imagePaths: ["a", "b"],
    });
  });

  it("maps an anonymous kudo without any sender detail", () => {
    const view = toKudoView({
      ...row,
      is_anonymous: true,
      sender_id: null,
      sender_name: "Doraemon",
      sender_avatar_url: null,
      sender_department_code: null,
      sender_hero_title: null,
      sender_star_level: null,
    });
    expect(view.isAnonymous).toBe(true);
    expect(view.sender).toEqual({ id: null, name: "Doraemon", avatarUrl: null, departmentCode: null, heroTitle: null, starLevel: 0 });
  });

  it("never passes stored markup through unchecked", () => {
    const view = toKudoView({
      ...row,
      body_html: '<p>Hi<img src=x onerror=alert(1)><script>alert(2)</script></p><p>there</p>',
      body_text: "something else entirely",
    });
    expect(view.bodyHtml).toBe("<p>Hi</p><p>there</p>");
    expect(view.bodyText).toBe("Hi\nthere");
  });

  it("marks a kudo edited when it was updated after it was sent", () => {
    expect(toKudoView({ ...row, updated_at: "2025-12-27T00:00:00+00:00" }).isEdited).toBe(true);
  });
});

describe("toProfileStatsView", () => {
  const stats = { id: "u1", kudos_received: 12, kudos_sent: 3, heart_points: 9, hero_title: "rising" as const, star_level: 1 };

  it("maps my own stats with box counts", () => {
    expect(toProfileStatsView({ ...stats, boxes_opened: 1, boxes_unopened: 2 })).toEqual({
      kudosReceived: 12,
      kudosSent: 3,
      heartPoints: 9,
      heroTitle: "rising",
      starLevel: 1,
      boxes: { opened: 1, unopened: 2 },
    });
  });

  it("has no box counts for someone else", () => {
    expect(toProfileStatsView({ ...stats, boxes_opened: null, boxes_unopened: null }).boxes).toBeNull();
  });
});

describe("prepareKudoBody", () => {
  it("keeps the editor's formatting", () => {
    const html = "<p><b>Bold</b> <i>italic</i> <s>gone</s></p><ol><li>one</li></ol><blockquote>quote</blockquote>";
    expect(prepareKudoBody(html).html).toBe(html);
  });

  it("removes scripts, styles, event handlers and unknown tags", () => {
    const { html } = prepareKudoBody('<p onclick="x()" style="color:red">Hi<script>alert(1)</script><img src=x onerror=alert(1)><iframe src="https://e.com"></iframe></p>');
    expect(html).toBe("<p>Hi</p>");
  });

  it("keeps web links and makes them open safely", () => {
    expect(prepareKudoBody('<a href="https://sun-asterisk.com/a?b=1" onclick="x()">link</a>').html).toBe(
      '<a href="https://sun-asterisk.com/a?b=1" target="_blank" rel="noopener noreferrer nofollow">link</a>',
    );
  });

  it.each(["javascript:alert(1)", "data:text/html,<b>x</b>", "//evil.test", "/relative", "mailto:a@example.com"])(
    "drops a link that is not http or https (%s)",
    (href) => {
      expect(prepareKudoBody(`<a href="${href}">link</a>`).html).not.toContain("href");
    },
  );

  it("keeps a mention only when it points at a user id", () => {
    const id = "10000000-0000-4000-8000-000000000001";
    expect(prepareKudoBody(`<span data-mention="${id}" class="x">@Anh</span>`).html).toBe(`<span data-mention="${id}">@Anh</span>`);
    expect(prepareKudoBody('<span data-mention="x onmouseover=1">@Anh</span>').html).toBe("<span>@Anh</span>");
    expect(prepareKudoBody('<span class="x">plain</span>').html).toBe("<span>plain</span>");
  });

  it("returns the plain text with one line per block and decoded characters", () => {
    expect(prepareKudoBody("<p>Tom &amp; Jerry &lt;3</p><ol><li>one</li><li>two</li></ol><p>a<br>b</p>").text).toBe(
      "Tom & Jerry <3\none\ntwo\na\nb",
    );
  });

  it("keeps lines apart for editors that use div and nested lists", () => {
    expect(prepareKudoBody("a<div>b</div><div>c</div>")).toEqual({ html: "a<p>b</p><p>c</p>", text: "a\nb\nc" });
    expect(prepareKudoBody("<ul><li>a<ul><li>b</li></ul></li></ul>").text).toBe("a\nb");
  });

  it("does not count invisible characters as text", () => {
    expect(prepareKudoBody("<p>\u200B\uFEFF</p>").text).toBe("");
    expect(prepareKudoBody("<p>a\u200Bb</p>").text).toBe("ab");
  });

  it("returns empty text for markup with no words", () => {
    expect(prepareKudoBody("<p> </p><p><br></p>").text).toBe("");
  });

  it("does not let escaped markup turn into tags", () => {
    const { html, text } = prepareKudoBody("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
    expect(html).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
    expect(text).toBe("<script>alert(1)</script>");
  });
});
