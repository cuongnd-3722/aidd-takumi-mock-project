import { cleanup, fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDismiss } from "./use-dismiss";

function Panel({ open, onDismiss }: { open: boolean; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, onDismiss);
  return (
    <>
      <div ref={ref}>
        <button>inside</button>
      </div>
      <button>outside</button>
    </>
  );
}

describe("useDismiss", () => {
  afterEach(cleanup);

  it("dismisses on a press outside the panel", () => {
    const onDismiss = vi.fn();
    const { getByText } = render(<Panel open onDismiss={onDismiss} />);
    fireEvent.pointerDown(getByText("outside"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("stays open on a press inside the panel", () => {
    const onDismiss = vi.fn();
    const { getByText } = render(<Panel open onDismiss={onDismiss} />);
    fireEvent.pointerDown(getByText("inside"));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("dismisses on Escape and ignores other keys", () => {
    const onDismiss = vi.fn();
    render(<Panel open onDismiss={onDismiss} />);
    fireEvent.keyDown(document, { key: "Enter" });
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("does nothing while closed and stops listening after unmount", () => {
    const onDismiss = vi.fn();
    const { getByText, rerender, unmount } = render(<Panel open={false} onDismiss={onDismiss} />);
    fireEvent.pointerDown(getByText("outside"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).not.toHaveBeenCalled();

    rerender(<Panel open onDismiss={onDismiss} />);
    unmount();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
