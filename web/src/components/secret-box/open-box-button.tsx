"use client";

import { Button } from "@/components/ui/button";
import { useKudosUi } from "@/components/kudos/kudos-ui-provider";

export function OpenBoxButton({
  unopened,
  label,
}: {
  unopened: number;
  label: string;
}) {
  const { openSecretBox } = useKudosUi();
  return (
    <Button
      size="lg"
      disabled={unopened <= 0}
      onClick={() => openSecretBox(unopened)}
      className="mt-6 w-full disabled:cursor-not-allowed disabled:opacity-50"
    >
      {label}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.500-3-5-3.500-5-1.500S9 7 12 7zm0 0c1.500-3 5-3.500 5-1.500S15 7 12 7z" />
      </svg>
    </Button>
  );
}
