import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";
import { apiHeaders, type SessionFile } from "./session-cookie";
import { localSupabase } from "./supabase-local";

export type FeedRecord = {
  id: string;
  title: string;
  created_at: string;
  heart_points: number;
  hashtag_ids: number[];
  hashtag_names: string[];
  recipient_id: string;
  recipient_name: string;
  recipient_department_id: number | null;
  recipient_department_code: string | null;
};

export function kudosApi(request: APIRequestContext) {
  const { url, publishableKey } = localSupabase();
  const headers = (session: keyof SessionFile) =>
    apiHeaders(session, publishableKey);

  const rpc = async <T>(
    session: keyof SessionFile,
    name: string,
    data: object,
  ): Promise<T> => {
    const response = await request.post(`${url}/rest/v1/rpc/${name}`, {
      headers: headers(session),
      data,
    });
    if (!response.ok()) {
      throw new Error(`${name} failed: ${await response.text()}`);
    }
    return (await response.json()) as T;
  };

  const feed = async (
    query: string,
    session: keyof SessionFile = "shared",
  ): Promise<FeedRecord[]> => {
    const response = await request.get(
      `${url}/rest/v1/kudos_feed?status=eq.public&${query}`,
      { headers: headers(session) },
    );
    return (await response.json()) as FeedRecord[];
  };

  const count = async (
    session: keyof SessionFile = "shared",
  ): Promise<number> => {
    const response = await request.get(
      `${url}/rest/v1/kudos_feed?status=eq.public&select=id`,
      {
        headers: { ...headers(session), Prefer: "count=exact", Range: "0-0" },
      },
    );
    return Number(response.headers()["content-range"].split("/")[1]);
  };

  const profile = async (
    session: keyof SessionFile,
  ): Promise<{ id: string; name: string }> => {
    const [row] = await rpc<{ id: string; full_name: string }[]>(
      session,
      "my_profile",
      {},
    );
    return { id: row.id, name: row.full_name };
  };

  const profileId = async (session: keyof SessionFile): Promise<string> =>
    (await profile(session)).id;

  const call = (session: keyof SessionFile, name: string, data: object) =>
    request.post(`${url}/rest/v1/rpc/${name}`, {
      headers: headers(session),
      data,
    });

  const openBox = (session: keyof SessionFile) =>
    call(session, "open_secret_box", {});

  const openBoxOnlyIf = (session: keyof SessionFile, filter: string) =>
    request.post(`${url}/rest/v1/rpc/open_secret_box?${filter}`, {
      headers: {
        ...headers(session),
        Accept: "application/vnd.pgrst.object+json",
      },
      data: {},
    });

  const heart = (session: keyof SessionFile, id: string) =>
    rpc(session, "toggle_heart", { p_kudo: id });

  const setStatus = async (id: string, status: "public" | "spam") => {
    const response = await call("admin", "set_kudo_status", {
      p_id: id,
      p_status: status,
    });
    if (!response.ok()) {
      throw new Error(`set_kudo_status failed: ${await response.text()}`);
    }
  };

  const update = (session: keyof SessionFile, id: string, title: string) =>
    call(session, "update_kudo", {
      p_id: id,
      p_title: title,
      p_body_html: "<p>Changed through the API</p>",
      p_body_text: "Changed through the API",
      p_hashtag_ids: [1],
      p_image_paths: [],
    });

  const send = async (
    from: keyof SessionFile,
    to: keyof SessionFile,
    options: { nickname?: string; body?: string } = {},
  ): Promise<{ id: string; title: string }> => {
    const title = `E2E ${randomUUID()}`;
    const body = options.body ?? "Sent by a browser test";
    const id = await rpc<string>(from, "send_kudo", {
      p_recipient: await profileId(to),
      p_title: title,
      p_body_html: `<p>${body}</p>`,
      p_body_text: body,
      p_hashtag_ids: [1],
      p_image_paths: [],
      p_is_anonymous: Boolean(options.nickname),
      p_nickname: options.nickname ?? null,
    });
    return { id, title };
  };

  const notifications = async (
    session: keyof SessionFile,
    query: string,
  ): Promise<{ id: number; type: string }[]> => {
    const response = await request.get(
      `${url}/rest/v1/notifications?select=id,type&${query}`,
      { headers: headers(session) },
    );
    return (await response.json()) as { id: number; type: string }[];
  };

  const stats = async (session: keyof SessionFile) => {
    const id = await profileId(session);
    const response = await request.get(
      `${url}/rest/v1/profile_stats?id=eq.${id}&select=*`,
      { headers: headers(session) },
    );
    const [row] = (await response.json()) as Record<string, number>[];
    return row;
  };

  return {
    feed,
    count,
    send,
    stats,
    profile,
    profileId,
    heart,
    call,
    openBox,
    notifications,
    openBoxOnlyIf,
    setStatus,
    update,
  };
}
