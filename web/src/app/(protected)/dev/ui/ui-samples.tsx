"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal, SidePanel } from "@/components/ui/modal";
import { useToast } from "@/hooks/use-toast";

const BUTTON = "h-12 cursor-pointer rounded-lg bg-gold px-4 font-bold text-ink focus-visible:outline-2 focus-visible:outline-white";

export function UiSamples() {
  const [open, setOpen] = useState<"modal" | "side" | null>(null);
  const [closed, setClosed] = useState(0);
  const { show } = useToast();
  const close = () => {
    setOpen(null);
    setClosed((count) => count + 1);
  };
  const body = (
    <div className="flex flex-col gap-4">
      <input aria-label="Sample field" className="h-12 rounded border border-gold-line bg-transparent px-3" />
      <button type="button" className={BUTTON} onClick={() => show("Toast over modal")}>
        Toast from inside
      </button>
      <button type="button" className={BUTTON} onClick={() => setOpen("side")}>
        Switch to side panel
      </button>
    </div>
  );
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" className={BUTTON} onClick={() => setOpen("modal")}>
        Open modal
      </button>
      <button type="button" className={BUTTON} onClick={() => setOpen("side")}>
        Open side panel
      </button>
      <button type="button" className={BUTTON} onClick={() => show("Sample toast")}>
        Show toast
      </button>
      <p>Closed {closed} times</p>
      <Avatar name="Nguyễn Minh Anh" />
      <EmptyState>Chưa có dữ liệu</EmptyState>
      <Modal open={open === "modal"} onClose={close} title="Sample modal">
        {body}
      </Modal>
      <SidePanel open={open === "side"} onClose={close} title="Sample side panel">
        {body}
      </SidePanel>
    </div>
  );
}
