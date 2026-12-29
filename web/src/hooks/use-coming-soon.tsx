"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export const COMING_SOON_DURATION_MS = 3000;

type ComingSoon = { visible: boolean; show(): void };

const ComingSoonContext = createContext<ComingSoon | null>(null);

export function ComingSoonProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback(() => {
    clearTimeout(timer.current);
    setVisible(true);
    timer.current = setTimeout(() => setVisible(false), COMING_SOON_DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const value = useMemo(() => ({ visible, show }), [visible, show]);
  return <ComingSoonContext value={value}>{children}</ComingSoonContext>;
}

export function useComingSoon(): ComingSoon {
  const value = useContext(ComingSoonContext);
  if (!value) {
    throw new Error("useComingSoon must be used inside ComingSoonProvider");
  }
  return value;
}
