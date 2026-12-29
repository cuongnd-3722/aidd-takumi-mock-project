"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  loadKudoAction,
  toggleHeartAction,
} from "@/app/(protected)/kudos/actions";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/hooks/use-toast";
import { kudoIdFromPath, toggledHeart } from "@/lib/kudos-board";
import type { BoardKudo } from "@/server/kudos";
import { KudoDetail } from "./kudo-detail";

type Heart = { heartedByMe: boolean; heartPoints: number };
type Picture = { url: string; alt: string };

type Board = {
  meId: string;
  heartOf(kudo: BoardKudo): Heart;
  toggleHeart(kudo: BoardKudo): void;
  openKudo(kudo: BoardKudo): void;
  openKudoById(id: string): void;
  closeKudo(): void;
  copyLink(id: string): void;
  viewImage(picture: Picture): void;
};

const BoardContext = createContext<Board | null>(null);

export function BoardProvider({
  meId,
  board = false,
  children,
}: {
  meId: string;
  board?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("kudos.board");
  const toast = useToast();
  const detailTitleId = useId();
  const [hearts, setHearts] = useState<Record<string, Heart>>({});
  const [seen, setSeen] = useState<Record<string, BoardKudo>>({});
  const [picture, setPicture] = useState<Picture | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const closing = useRef(false);

  useEffect(() => {
    const sync = () => {
      closing.current = false;
      setViewId(kudoIdFromPath(window.location.pathname));
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const busy = useRef(new Set<string>());

  const heartOf = useCallback(
    (kudo: BoardKudo): Heart =>
      hearts[kudo.id] ?? {
        heartedByMe: kudo.heartedByMe,
        heartPoints: kudo.heartPoints,
      },
    [hearts],
  );

  const toggleHeart = useCallback(
    (kudo: BoardKudo) => {
      if (kudo.isMine || busy.current.has(kudo.id)) {
        return;
      }
      busy.current.add(kudo.id);
      const before = heartOf(kudo);
      const put = (heart: Heart) =>
        setHearts((current) => ({ ...current, [kudo.id]: heart }));
      put(toggledHeart(before));
      toggleHeartAction(kudo.id)
        .catch(() => ({ ok: false as const }))
        .then((result) => {
          busy.current.delete(kudo.id);
          if (result.ok) {
            put({
              heartedByMe: result.heartedByMe,
              heartPoints: result.heartPoints,
            });
          } else {
            put(before);
            toast.show(t("heartFailed"));
          }
        });
    },
    [heartOf, t, toast],
  );

  const openKudo = useCallback((kudo: BoardKudo) => {
    setSeen((current) => ({ ...current, [kudo.id]: kudo }));
    setViewId(kudo.id);
    window.history.pushState(null, "", `/kudos/${kudo.id}`);
  }, []);

  const opening = useRef(false);
  const openKudoById = useCallback(
    (id: string) => {
      if (opening.current) {
        return;
      }
      opening.current = true;
      const from = window.location.pathname;
      loadKudoAction(id)
        .catch(() => null)
        .then((kudo) => {
          opening.current = false;
          if (!kudo) {
            toast.show(t("spot.openFailed"));
          } else if (window.location.pathname === from) {
            openKudo(kudo);
          }
        });
    },
    [openKudo, t, toast],
  );

  const closeKudo = useCallback(() => {
    if (!closing.current && kudoIdFromPath(window.location.pathname)) {
      closing.current = true;
      window.history.back();
    }
  }, []);

  useEffect(() => {
    if (board && kudoIdFromPath(window.location.pathname)) {
      window.location.replace(window.location.href);
    }
  }, [board]);

  const copyLink = useCallback(
    (id: string) => {
      navigator.clipboard
        .writeText(`${window.location.origin}/kudos/${id}`)
        .then(
          () => toast.show(t("copied")),
          () => toast.show(t("copyFailed")),
        );
    },
    [t, toast],
  );

  const value = useMemo(
    () => ({
      meId,
      heartOf,
      toggleHeart,
      openKudo,
      openKudoById,
      closeKudo,
      copyLink,
      viewImage: setPicture,
    }),
    [meId, heartOf, toggleHeart, openKudo, openKudoById, closeKudo, copyLink],
  );

  const viewed = viewId ? seen[viewId] : undefined;

  return (
    <BoardContext value={value}>
      {children}
      {viewed ? (
        <Modal
          open
          onClose={closeKudo}
          title={viewed.title}
          tone="light"
          labelledBy={detailTitleId}
        >
          <KudoDetail
            kudo={viewed}
            titleId={detailTitleId}
            close={{ onClick: closeKudo }}
          />
        </Modal>
      ) : null}
      {picture ? (
        <Modal open onClose={() => setPicture(null)} title={picture.alt}>
          <Image
            src={picture.url}
            alt={picture.alt}
            width={1200}
            height={1200}
            unoptimized
            className="mx-auto h-auto max-h-[70vh] w-auto max-w-full rounded-lg"
          />
        </Modal>
      ) : null}
    </BoardContext>
  );
}

export function useBoard(): Board {
  const value = useContext(BoardContext);
  if (!value) {
    throw new Error("useBoard must be used inside BoardProvider");
  }
  return value;
}
