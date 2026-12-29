"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  checkNoticesAction,
  readAllNoticesAction,
  readNoticeAction,
} from "@/app/(protected)/notifications/actions";
import { usePolling } from "@/hooks/use-polling";
import { NOTHING_SEEN, seeAll, seeOne, type Seen } from "@/lib/notifications";

const POLL_MS = 30_000;

type Notices = {
  unread: number;
  seen: Seen;
  read(id: number): void;
  readAll(upTo: number): Promise<boolean>;
};

const NoticesContext = createContext<Notices | null>(null);

export function NoticesProvider({
  initialUnread,
  children,
}: {
  initialUnread: number;
  children: ReactNode;
}) {
  const [unread, setUnread] = useState(initialUnread);
  const [seen, setSeen] = useState<Seen>(NOTHING_SEEN);
  const sync = useCallback(() => {
    checkNoticesAction().then(setUnread, () => undefined);
  }, []);
  usePolling(sync, POLL_MS);

  const read = useCallback((id: number) => {
    setSeen((current) => seeOne(current, id));
    readNoticeAction(id).then(setUnread, () => undefined);
  }, []);
  const readAll = useCallback((upTo: number) => {
    setSeen((current) => seeAll(current, upTo));
    return readAllNoticesAction(upTo).then(
      (left) => {
        setUnread(left);
        return true;
      },
      () => false,
    );
  }, []);
  const value = useMemo(
    () => ({ unread, seen, read, readAll }),
    [unread, seen, read, readAll],
  );
  return <NoticesContext value={value}>{children}</NoticesContext>;
}

export function useNotices(): Notices {
  const value = useContext(NoticesContext);
  if (!value) {
    throw new Error("useNotices must be used inside NoticesProvider");
  }
  return value;
}
