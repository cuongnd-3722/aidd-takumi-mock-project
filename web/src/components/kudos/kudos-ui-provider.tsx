"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import {
  loadKudoAction,
  type PersonOption,
} from "@/app/(protected)/kudos/actions";
import { useToast } from "@/hooks/use-toast";
import { boxReducer, initialBox } from "@/lib/secret-box";
import type { Hashtag } from "@/server/content";
import type { BoardKudo } from "@/server/kudos";
import { RulesPanel } from "./rules-panel";

const SecretBoxModal = dynamic(
  () =>
    import("../secret-box/secret-box-modal").then(
      (module) => module.SecretBoxModal,
    ),
  { ssr: false },
);
const WriteKudoModal = dynamic(
  () => import("./write-kudo-modal").then((module) => module.WriteKudoModal),
  { ssr: false },
);

type KudosUi = {
  openWriteKudo(recipient?: PersonOption): void;
  openEditKudo(kudo: BoardKudo): void;
  openRules(): void;
  openSecretBox(unopened: number): void;
  patches: Record<string, BoardKudo>;
};

const KudosUiContext = createContext<KudosUi | null>(null);

export function KudosUiProvider({
  hashtags,
  children,
}: {
  hashtags: Hashtag[];
  children: ReactNode;
}) {
  const t = useTranslations("kudos.write");
  const toast = useToast();
  const [write, setWrite] = useState<{
    round: number;
    open: boolean;
    recipient: PersonOption | null;
    editing: BoardKudo | null;
  }>({
    round: 0,
    open: false,
    recipient: null,
    editing: null,
  });
  const [rulesOpen, setRulesOpen] = useState(false);
  const [box, dispatchBox] = useReducer(boxReducer, 0, initialBox);
  const [boxDialog, setBoxDialog] = useState({ used: false, open: false });
  const openSecretBox = useCallback((unopened: number) => {
    dispatchBox({ type: "reopen", unopened });
    setBoxDialog({ used: true, open: true });
  }, []);
  const [patches, setPatches] = useState<Record<string, BoardKudo>>({});
  const refresh = useCallback((id: string) => {
    loadKudoAction(id).then(
      (kudo) => kudo && setPatches((current) => ({ ...current, [id]: kudo })),
      () => undefined,
    );
  }, []);

  const openWriteKudo = useCallback((recipient?: PersonOption) => {
    setRulesOpen(false);
    setWrite((current) => ({
      round: current.round + 1,
      open: true,
      recipient: recipient ?? null,
      editing: null,
    }));
  }, []);
  const openEditKudo = useCallback(
    (kudo: BoardKudo) => {
      if (kudo.imageUrls.length !== kudo.imagePaths.length) {
        toast.show(t("imagesUnavailable"));
        return;
      }
      setWrite((current) => ({
        round: current.round + 1,
        open: true,
        recipient: null,
        editing: kudo,
      }));
    },
    [t, toast],
  );
  const openRules = useCallback(() => setRulesOpen(true), []);
  const value = useMemo(
    () => ({ openWriteKudo, openEditKudo, openRules, openSecretBox, patches }),
    [openWriteKudo, openEditKudo, openRules, openSecretBox, patches],
  );

  return (
    <KudosUiContext value={value}>
      {children}
      <RulesPanel
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        onWrite={() => openWriteKudo()}
      />
      {write.round > 0 ? (
        <WriteKudoModal
          key={write.round}
          open={write.open}
          onClose={() => setWrite((current) => ({ ...current, open: false }))}
          hashtags={hashtags}
          initialRecipient={write.recipient}
          editing={write.editing}
          onSaved={refresh}
        />
      ) : null}
      {boxDialog.used ? (
        <SecretBoxModal
          open={boxDialog.open}
          state={box}
          dispatch={dispatchBox}
          onClose={() => setBoxDialog({ used: true, open: false })}
        />
      ) : null}
    </KudosUiContext>
  );
}

export function useKudosUi(): KudosUi {
  const value = useContext(KudosUiContext);
  if (!value) {
    throw new Error("useKudosUi must be used inside KudosUiProvider");
  }
  return value;
}
