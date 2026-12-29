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

  const profileId = async (session: keyof SessionFile): Promise<string> => {
    const [profile] = await rpc<{ id: string }[]>(session, "my_profile", {});
    return profile.id;
  };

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

  const stats = async (session: keyof SessionFile) => {
    const id = await profileId(session);
    const response = await request.get(
      `${url}/rest/v1/profile_stats?id=eq.${id}&select=*`,
      { headers: headers(session) },
    );
    const [row] = (await response.json()) as Record<string, number>[];
    return row;
  };

  return { feed, count, send, stats, profileId };
}
