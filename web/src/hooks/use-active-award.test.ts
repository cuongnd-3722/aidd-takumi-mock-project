import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AWARD_SLUGS } from "@/lib/award-slug";
import { useActiveAward } from "./use-active-award";

const scroll = () => window.dispatchEvent(new Event("scroll"));

function mountSections() {
  for (const slug of AWARD_SLUGS) {
    const section = document.createElement("section");
    section.id = slug;
    section.scrollIntoView = vi.fn();
    document.body.append(section);
  }
}

function placeSections(tops: Partial<Record<(typeof AWARD_SLUGS)[number], number>>) {
  for (const slug of AWARD_SLUGS) {
    const top = tops[slug] ?? 5000;
    document.getElementById(slug)!.getBoundingClientRect = () => ({ top }) as DOMRect;
  }
}

describe("useActiveAward", () => {
  beforeEach(() => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    window.scrollTo = vi.fn();
    window.history.replaceState(null, "", "/awards");
    vi.stubGlobal("innerHeight", 900);
    mountSections();
  });
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("starts on Top Talent when there is no hash", () => {
    expect(renderHook(() => useActiveAward()).result.current.active).toBe("top-talent");
  });

  it("starts on the award named in the hash", () => {
    window.history.replaceState(null, "", "/awards#mvp");
    expect(renderHook(() => useActiveAward()).result.current.active).toBe("mvp");
  });

  it("falls back to Top Talent for an unknown hash", () => {
    window.history.replaceState(null, "", "/awards#nope");
    expect(renderHook(() => useActiveAward()).result.current.active).toBe("top-talent");
  });

  it("select marks the award active, updates the hash and scrolls to it smoothly", () => {
    const { result } = renderHook(() => useActiveAward());
    act(() => result.current.select("best-manager"));

    expect(result.current.active).toBe("best-manager");
    expect(window.location.hash).toBe("#best-manager");
    expect(document.getElementById("best-manager")!.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
  });

  it("follows the last award whose top has passed the reading line", () => {
    const { result } = renderHook(() => useActiveAward());
    placeSections({ "top-talent": -900, "top-project": -200, "top-project-leader": 100, "best-manager": 900 });
    act(scroll);
    expect(result.current.active).toBe("top-project-leader");
  });

  it("returns to Top Talent when the page is scrolled back to the top", () => {
    const { result } = renderHook(() => useActiveAward());
    placeSections({ "top-talent": -900, "top-project": -200, "top-project-leader": -100, "best-manager": -50, "signature-2025-creator": 0, mvp: 10 });
    act(scroll);
    expect(result.current.active).toBe("mvp");

    placeSections({ "top-talent": 700, "top-project": 1400 });
    act(scroll);
    expect(result.current.active).toBe("top-talent");
  });

  it("follows a hash change made by the browser", () => {
    const { result } = renderHook(() => useActiveAward());
    act(() => result.current.select("mvp"));
    act(() => {
      window.history.replaceState(null, "", "/awards#top-project-leader");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(result.current.active).toBe("top-project-leader");
  });

  it("picks up a page that was already scrolled before it mounted", () => {
    vi.stubGlobal("scrollY", 2400);
    placeSections({ "top-talent": -1800, "top-project": -1100, "top-project-leader": -400, "best-manager": 300 });
    expect(renderHook(() => useActiveAward()).result.current.active).toBe("best-manager");
  });

  it("stops following the scroll position after unmount", () => {
    const { result, unmount } = renderHook(() => useActiveAward());
    unmount();
    placeSections({ "top-talent": -900, "top-project": -200 });
    act(scroll);
    expect(result.current.active).toBe("top-talent");
  });
});
