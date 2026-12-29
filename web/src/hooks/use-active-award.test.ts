import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AWARD_SLUGS } from "@/lib/award-slug";
import { useActiveAward } from "./use-active-award";

type ObserverCallback = (entries: Pick<IntersectionObserverEntry, "isIntersecting" | "target">[]) => void;

let observerCallback: ObserverCallback | undefined;
let observed: Element[] = [];
const disconnect = vi.fn();

class FakeIntersectionObserver {
  constructor(callback: ObserverCallback) {
    observerCallback = callback;
  }
  observe(element: Element) {
    observed.push(element);
  }
  disconnect = disconnect;
}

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
    observed = [];
    observerCallback = undefined;
    disconnect.mockClear();
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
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
    expect(observed.map((element) => element.id)).toEqual([...AWARD_SLUGS]);

    placeSections({ "top-talent": -900, "top-project": -200, "top-project-leader": 100, "best-manager": 900 });
    act(() => observerCallback!([]));
    expect(result.current.active).toBe("top-project-leader");
  });

  it("returns to Top Talent when the page is scrolled back to the top", () => {
    const { result } = renderHook(() => useActiveAward());
    placeSections({ "top-talent": -900, "top-project": -200, "top-project-leader": -100, "best-manager": -50, "signature-2025-creator": 0, mvp: 10 });
    act(() => observerCallback!([]));
    expect(result.current.active).toBe("mvp");

    placeSections({ "top-talent": 700, "top-project": 1400 });
    act(() => observerCallback!([]));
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

  it("reset clears the hash, returns to Top Talent and scrolls to the top", () => {
    window.history.replaceState(null, "", "/awards#mvp");
    const { result } = renderHook(() => useActiveAward());
    act(() => result.current.reset());

    expect(result.current.active).toBe("top-talent");
    expect(window.location.hash).toBe("");
    expect(window.location.pathname).toBe("/awards");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("stops observing on unmount", () => {
    renderHook(() => useActiveAward()).unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("works without IntersectionObserver support", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const { result } = renderHook(() => useActiveAward());
    act(() => result.current.select("mvp"));
    expect(result.current.active).toBe("mvp");
  });
});
