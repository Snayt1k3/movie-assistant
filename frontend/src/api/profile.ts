import { z } from "zod";
import { authedRequest, failureMessage, getParsed } from "./authed";
import type { ApiResult } from "./result";
import type { Profile, WatchPeriod, WatchStats } from "./types";

const ProfileStatsSchema = z.object({
  library: z.record(z.string(), z.number()), // статусов без тайтлов в ответе нет
  favorites: z.number(),
  rated: z.number(),
  avg_rating: z.number().nullable(),
  episodes_watched: z.number(),
  followers: z.number(),
  following: z.number(),
  reviews: z.number(),
  collections: z.number(),
});

const ProfileSchema = z.object({
  id: z.number(),
  username: z.string().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  profile_visibility: z.enum(["public", "followers", "private"]),
  is_pro: z.boolean(),
  created_at: z.string(),
  is_me: z.boolean(),
  is_following: z.boolean(),
  follows_you: z.boolean(),
  stats: ProfileStatsSchema.nullable(), // null — настройки видимости скрывают профиль от зрителя
}) satisfies z.ZodType<Profile>;

export type ProfileResult =
  { kind: "ok"; profile: Profile } | { kind: "not_found" } | { kind: "error"; message: string };

// userRef — числовой id или username
export async function getProfile(userRef: string): Promise<ProfileResult> {
  const r = await authedRequest("GET", `/api/v1/users/${encodeURIComponent(userRef)}`);
  // 422 — ref не похож ни на id, ни на username: для человека это тоже «нет такого»
  if (r.kind === "http_error" && (r.status === 404 || r.status === 422)) {
    return { kind: "not_found" };
  }
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = ProfileSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", profile: parsed.data };
}

// Подписка и отписка идемпотентны: повтор не ломает состояние
export async function setFollowing(userRef: string, follow: boolean): Promise<ApiResult<null>> {
  const r = await authedRequest(follow ? "PUT" : "DELETE", `/api/v1/users/${userRef}/follow`);
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };
  return { kind: "ok", data: null };
}

const WatchTotalsSchema = z.object({
  minutes: z.number(),
  episodes: z.number(),
  movies: z.number(),
});

const WatchStatsSchema = z.object({
  period: z.enum(["week", "month", "year"]),
  total: WatchTotalsSchema,
  buckets: z.array(WatchTotalsSchema.extend({ date: z.string() })),
}) satisfies z.ZodType<WatchStats>;

// Сколько просмотрено за последние 7 дней, 30 дней или 12 месяцев
export function getWatchStats(period: WatchPeriod): Promise<ApiResult<WatchStats>> {
  return getParsed(
    `/api/v1/users/me/watch-stats?${new URLSearchParams({ period })}`,
    WatchStatsSchema,
  );
}
