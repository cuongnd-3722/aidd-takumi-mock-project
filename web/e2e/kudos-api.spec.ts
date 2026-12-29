import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { apiHeaders } from "./support/session-cookie";
import { localSupabase } from "./support/supabase-local";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("the Kudos rules hold through the real API: upload, anonymous send, heart, moderate", async ({ request }) => {
  const { url, publishableKey } = localSupabase();
  const sender = apiHeaders("shared", publishableKey);
  const reader = apiHeaders("second", publishableKey);
  const admin = apiHeaders("admin", publishableKey);
  const rpc = (headers: Record<string, string>, name: string, data: object) =>
    request.post(`${url}/rest/v1/rpc/${name}`, { headers, data });
  const idOf = async (headers: Record<string, string>) => {
    const [profile] = await (await rpc(headers, "my_profile", {})).json();
    return profile.id as string;
  };
  const senderId = await idOf(sender);
  const readerId = await idOf(reader);

  const image = randomUUID();
  const upload = (name: string, contentType: string) =>
    request.post(`${url}/storage/v1/object/kudo-images/${name}`, { headers: { ...sender, "Content-Type": contentType }, data: PNG });
  expect((await upload(image, "image/png")).status()).toBe(200);
  expect((await upload(randomUUID(), "text/html")).ok()).toBe(false);
  expect((await upload(`${senderId}/photo.png`, "image/png")).ok()).toBe(false);

  const presigned = randomUUID();
  const ticket = await request.post(`${url}/storage/v1/object/upload/sign/kudo-images/${presigned}`, {
    headers: { ...sender, "x-upsert": "true" },
  });
  expect(ticket.status()).toBe(200);
  const ticketPath = ((await ticket.json()) as { url: string }).url;
  const useTicket = () =>
    request.put(`${url}/storage/v1${ticketPath}`, { headers: { "Content-Type": "image/png", "x-upsert": "true" }, data: PNG });
  expect((await useTicket()).status()).toBe(200);

  const sign = (headers: Record<string, string>) =>
    request.post(`${url}/storage/v1/object/sign/kudo-images/${image}`, { headers, data: { expiresIn: 60 } });
  expect((await sign(reader)).ok()).toBe(false);

  const hashtags = await (await request.get(`${url}/rest/v1/hashtags?select=id&order=sort_order&limit=2`, { headers: sender })).json();
  const sent = await rpc(sender, "send_kudo", {
    p_recipient: readerId,
    p_title: "E2E SECRET",
    p_body_html: "<p>From the API test</p>",
    p_body_text: "From the API test",
    p_hashtag_ids: hashtags.map((tag: { id: number }) => tag.id),
    p_image_paths: [image, presigned],
    p_is_anonymous: true,
    p_nickname: "Doraemon",
  });
  expect(sent.status()).toBe(200);
  const kudoId = (await sent.json()) as string;

  const feedOf = async (headers: Record<string, string>) => {
    const response = await request.get(`${url}/rest/v1/kudos_feed?id=eq.${kudoId}&select=*`, { headers });
    return { status: response.status(), text: await response.text() };
  };
  const seen = await feedOf(reader);
  expect(seen.status).toBe(200);
  expect(seen.text).toContain("Doraemon");
  expect(seen.text).not.toContain(senderId);

  expect((await sign(reader)).status()).toBe(200);
  expect((await useTicket()).ok(), "an attached image cannot be replaced").toBe(false);
  expect((await request.post(`${url}/storage/v1/object/kudo-images/${image}`, { headers: { ...sender, "Content-Type": "image/png", "x-upsert": "true" }, data: PNG })).ok()).toBe(false);
  const listing = await request.post(`${url}/storage/v1/object/list/kudo-images`, { headers: reader, data: { prefix: "", limit: 1000 } });
  expect(await listing.text()).not.toContain(senderId);
  for (const table of ["kudos", "hearts", "kudo_images", "secret_boxes"]) {
    expect((await request.get(`${url}/rest/v1/${table}?select=*`, { headers: reader })).ok(), table).toBe(false);
  }
  expect((await request.delete(`${url}/storage/v1/object/kudo-images/${image}`, { headers: sender })).ok()).toBe(false);
  expect((await sign(reader)).status()).toBe(200);

  expect(await (await rpc(reader, "toggle_heart", { p_kudo: kudoId })).json()).toEqual([{ hearted: true, heart_points: 1 }]);
  expect((await rpc(sender, "toggle_heart", { p_kudo: kudoId })).status()).toBe(400);

  const back = await rpc(reader, "send_kudo", {
    p_recipient: senderId,
    p_title: "E2E THANKS",
    p_body_html: "<p>Back at you</p>",
    p_body_text: "Back at you",
    p_hashtag_ids: [hashtags[0].id],
    p_image_paths: [],
    p_is_anonymous: false,
    p_nickname: null,
  });
  const backId = (await back.json()) as string;
  const crossfire = await Promise.all(
    Array.from({ length: 6 }, () => [rpc(reader, "toggle_heart", { p_kudo: kudoId }), rpc(sender, "toggle_heart", { p_kudo: backId })]).flat(),
  );
  expect(crossfire.map((response) => response.status()), "two people hearting each other at once never deadlock").toEqual(Array(12).fill(200));
  expect((await rpc(reader, "update_kudo", { p_id: kudoId, p_title: "x", p_body_html: "<p>x</p>", p_body_text: "x", p_hashtag_ids: [hashtags[0].id], p_image_paths: [] })).status()).toBe(403);
  expect((await rpc(reader, "set_kudo_status", { p_id: kudoId, p_status: "spam" })).status()).toBe(403);
  for (const internal of ["grant_secret_boxes", "set_kudo_parts", "check_kudo_content"]) {
    expect((await rpc(reader, internal, {})).ok(), internal).toBe(false);
  }

  expect((await rpc(admin, "set_kudo_status", { p_id: kudoId, p_status: "spam" })).status()).toBe(204);
  expect((await feedOf(reader)).text).toBe("[]");
  expect((await sign(reader)).ok()).toBe(false);
  expect((await feedOf(sender)).text).toContain('"status":"spam"');

  expect((await request.get(`${url}/rest/v1/kudos_feed?select=id&limit=1`, { headers: { apikey: publishableKey } })).ok()).toBe(false);
});
