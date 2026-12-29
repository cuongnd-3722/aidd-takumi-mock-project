"use client";

import type { PersonOption } from "@/app/(protected)/kudos/actions";
import { PenIcon } from "@/components/kudos/icons";
import { useKudosUi } from "@/components/kudos/kudos-ui-provider";

export function SendToButton({
  person,
  label,
}: {
  person: PersonOption;
  label: string;
}) {
  const { openWriteKudo } = useKudosUi();
  return (
    <button
      type="button"
      onClick={() => openWriteKudo(person)}
      className="flex min-h-[72px] w-full cursor-pointer items-center justify-center gap-3 rounded-[36px] border border-gold-line bg-gold/10 px-6 py-3 text-base leading-6 font-bold tracking-[0.15px] hover:bg-gold/20 focus-visible:outline-2 focus-visible:outline-gold"
    >
      <PenIcon className="shrink-0" />
      <span className="min-w-0 break-words">{label}</span>
    </button>
  );
}
