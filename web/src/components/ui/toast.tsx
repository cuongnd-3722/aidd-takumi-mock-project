"use client";

import { useToast } from "@/hooks/use-toast";

export function ToastRegion({ inDialog = false }: { inDialog?: boolean }) {
  const { message } = useToast();
  return (
    <div
      role="status"
      aria-live="polite"
      {...(inDialog ? {} : { "data-testid": "toast", "data-page-toast": true })}
      className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-6">
      {message ? (
        <p className="rounded-lg border border-gold-line bg-panel px-6 py-4 text-base leading-6 font-bold tracking-[0.15px] text-gold shadow-glow">
          {message}
        </p>
      ) : null}
    </div>
  );
}
