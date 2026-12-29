import { unstable_rethrow } from "next/navigation";
import {
  NOTICE_PAGE_SIZE,
  toNoticePage,
  type NoticePage,
} from "@/lib/notifications";
import { requireSession } from "./session";

const COLUMNS = "id, type, payload, read_at, created_at";

export async function getNotices(cursor: number | null): Promise<NoticePage> {
  const supabase = await requireSession();
  const query = supabase
    .from("notifications")
    .select(COLUMNS)
    .order("id", { ascending: false })
    .limit(NOTICE_PAGE_SIZE + 1);
  const { data, error } = await (cursor === null
    ? query
    : query.lt("id", cursor));
  if (error) {
    throw new Error(`Could not load notifications: ${error.message}`);
  }
  return toNoticePage(data, NOTICE_PAGE_SIZE);
}

export async function countUnread(): Promise<number> {
  const supabase = await requireSession();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) {
    throw new Error(`Could not count unread notifications: ${error.message}`);
  }
  return count ?? 0;
}

export async function countUnreadOrZero(): Promise<number> {
  try {
    return await countUnread();
  } catch (error) {
    unstable_rethrow(error);
    console.error("Unread notifications could not be counted:", error);
    return 0;
  }
}

export async function countUnopenedBoxes(): Promise<number> {
  const supabase = await requireSession();
  const { data, error } = await supabase
    .from("profile_stats")
    .select("boxes_unopened")
    .not("boxes_unopened", "is", null)
    .limit(1);
  if (error) {
    throw new Error(`Could not count Secret Boxes: ${error.message}`);
  }
  return (data as { boxes_unopened: number }[])[0]?.boxes_unopened ?? 0;
}
