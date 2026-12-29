import { act, cleanup, renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useComingSoon } from "./use-coming-soon";
import { ToastProvider, useToast } from "./use-toast";

const wrapper = ({ children }: { children: ReactNode }) => (
  <NextIntlClientProvider locale="vi" messages={{ common: { comingSoon: "Sắp ra mắt" } }}>
    <ToastProvider>{children}</ToastProvider>
  </NextIntlClientProvider>
);

describe("useComingSoon", () => {
  afterEach(cleanup);

  it("shows the translated notice as a toast", () => {
    const { result } = renderHook(() => ({ comingSoon: useComingSoon(), toast: useToast() }), { wrapper });
    expect(result.current.toast.message).toBeNull();
    act(() => result.current.comingSoon.show());
    expect(result.current.toast.message).toBe("Sắp ra mắt");
  });
});
