import { z } from "zod";
import { authedRequest, failureMessage, getParsed } from "./authed";
import { TitleShortSchema } from "./library";
import type { ApiResult } from "./result";
import type { Notification, NotificationPage, UnreadCount } from "./types";

const NotificationSchema = z.object({
  id: z.number(),
  kind: z.enum(["episode_release", "season_premiere", "movie_release"]),
  title: TitleShortSchema,
  date: z.string(), // день выхода: «2026-12-11»
  season: z.number().nullable(), // у фильма сезона и серий нет
  first_episode: z.number().nullable(),
  last_episode: z.number().nullable(),
  next_episode: z.number().nullable(), // какую из этих серий отметит «+1 серия»
  is_read: z.boolean(),
}) satisfies z.ZodType<Notification>;

const NotificationPageSchema = z.object({
  items: z.array(NotificationSchema),
  has_more: z.boolean(),
  unread: z.number(),
}) satisfies z.ZodType<NotificationPage>;

const UnreadSchema = z.object({ unread: z.number() }) satisfies z.ZodType<UnreadCount>;

const PAGE_SIZE = 20;

export function getNotifications(offset: number): Promise<ApiResult<NotificationPage>> {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
  return getParsed(`/api/v1/users/me/notifications?${query}`, NotificationPageSchema);
}

export function getUnread(): Promise<ApiResult<UnreadCount>> {
  return getParsed("/api/v1/users/me/notifications/unread", UnreadSchema);
}

// Прочитано всё по upToId включительно. То, что пришло позже показанного, останется новым
export async function markRead(upToId: number): Promise<ApiResult<UnreadCount>> {
  const r = await authedRequest("POST", "/api/v1/users/me/notifications/read", {
    up_to_id: upToId,
  });
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = UnreadSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", data: parsed.data };
}
