import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useMenu } from "./use-menu";

function Menu({ checked }: { checked?: string }) {
  const { open, toggle, close, containerRef, triggerRef, onMenuKeyDown } = useMenu();
  return (
    <>
      <div ref={containerRef}>
        <button ref={triggerRef} onClick={toggle}>
          trigger
        </button>
        {open ? (
          <div role="menu" onKeyDown={onMenuKeyDown}>
            {["one", "two", "three"].map((name) => (
              <button key={name} role="menuitemradio" aria-checked={name === checked} onClick={close}>
                {name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <button>elsewhere</button>
    </>
  );
}

const item = (name: string) => screen.getByRole("menuitemradio", { name });
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

describe("useMenu", () => {
  afterEach(cleanup);

  it("opens on the trigger and focuses the first item", () => {
    render(<Menu />);
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(screen.getByText("trigger"));
    expect(item("one")).toHaveProperty("ownerDocument.activeElement", item("one"));
  });

  it("focuses the checked item when there is one", () => {
    render(<Menu checked="two" />);
    fireEvent.click(screen.getByText("trigger"));
    expect(document.activeElement).toBe(item("two"));
  });

  it("moves through the items with the arrow, Home and End keys, wrapping around", () => {
    render(<Menu />);
    fireEvent.click(screen.getByText("trigger"));
    press("ArrowDown");
    expect(document.activeElement).toBe(item("two"));
    press("ArrowUp");
    press("ArrowUp");
    expect(document.activeElement).toBe(item("three"));
    press("ArrowDown");
    expect(document.activeElement).toBe(item("one"));
    press("End");
    expect(document.activeElement).toBe(item("three"));
    press("Home");
    expect(document.activeElement).toBe(item("one"));
    press("a");
    expect(document.activeElement).toBe(item("one"));
  });

  it("closes on Escape and returns focus to the trigger", () => {
    render(<Menu />);
    fireEvent.click(screen.getByText("trigger"));
    press("Escape");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("trigger"));
  });

  it("closes on Tab without pulling focus back", () => {
    render(<Menu />);
    fireEvent.click(screen.getByText("trigger"));
    press("Tab");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes when an item is chosen and when the trigger is pressed again", () => {
    render(<Menu />);
    fireEvent.click(screen.getByText("trigger"));
    fireEvent.click(item("two"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("trigger"));

    fireEvent.click(screen.getByText("trigger"));
    fireEvent.click(screen.getByText("trigger"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes on a press elsewhere and leaves focus where the user put it", () => {
    render(<Menu />);
    fireEvent.click(screen.getByText("trigger"));
    screen.getByText("elsewhere").focus();
    fireEvent.pointerDown(screen.getByText("elsewhere"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("elsewhere"));
  });
});
