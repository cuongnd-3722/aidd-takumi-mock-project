"use server";

import { parseCursor, type NoticePage } from "@/lib/notifications";
import {
  countUnopenedBoxes,
  countUnread,
  getNotices,
} from "@/server/notifications";
import { requireSession } from "@/server/session";

export async function loadNoticesAction(cursor: unknown): Promise<NoticePage> {
  return getNotices(parseCursor(cursor));
}

export async function checkNoticesAction(): Promise<number> {
  return countUnread();
}

export async function readNoticeAction(id: unknown): Promise<number> {
  const supabase = await requireSession();
  const noticeId = parseCursor(id);
  if (noticeId !== null) {
    const { error } = await supabase.rpc("mark_notification_read", {
      p_id: noticeId,
    });
    if (error) {
      console.error("readNoticeAction failed:", error.message);
    }
  }
  return countUnread();
}

export async function readAllNoticesAction(upTo: unknown): Promise<number> {
  const supabase = await requireSession();
  const newest = parseCursor(upTo);
  if (newest !== null) {
    const { error } = await supabase.rpc("mark_all_notifications_read", {
      p_up_to: newest,
    });
    if (error) {
      throw new Error(`Could not mark notifications read: ${error.message}`);
    }
  }
  return countUnread();
}

export async function unopenedBoxesAction(): Promise<number> {
  return countUnopenedBoxes();
}
