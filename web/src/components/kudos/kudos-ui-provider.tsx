"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { PersonOption } from "@/app/(protected)/kudos/actions";
import type { Hashtag } from "@/server/content";
import { RulesPanel } from "./rules-panel";

const WriteKudoModal = dynamic(() => import("./write-kudo-modal").then((module) => module.WriteKudoModal), { ssr: false });

type KudosUi = { openWriteKudo(recipient?: PersonOption): void; openRules(): void };

const KudosUiContext = createContext<KudosUi | null>(null);

export function KudosUiProvider({ hashtags, children }: { hashtags: Hashtag[]; children: ReactNode }) {
  const [write, setWrite] = useState<{ round: number; open: boolean; recipient: PersonOption | null }>({
    round: 0,
    open: false,
    recipient: null,
  });
  const [rulesOpen, setRulesOpen] = useState(false);

  const openWriteKudo = useCallback((recipient?: PersonOption) => {
    setRulesOpen(false);
    setWrite((current) => ({ round: current.round + 1, open: true, recipient: recipient ?? null }));
  }, []);
  const openRules = useCallback(() => setRulesOpen(true), []);
  const value = useMemo(() => ({ openWriteKudo, openRules }), [openWriteKudo, openRules]);

  return (
    <KudosUiContext value={value}>
      {children}
      <RulesPanel open={rulesOpen} onClose={() => setRulesOpen(false)} onWrite={() => openWriteKudo()} />
      {write.round > 0 ? (
        <WriteKudoModal
          key={write.round}
          open={write.open}
          onClose={() => setWrite((current) => ({ ...current, open: false }))}
          hashtags={hashtags}
          initialRecipient={write.recipient}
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
