import { z } from "zod";
import { authedRequest, failureMessage, getParsed } from "./authed";
import type { Method } from "./client";
import type { ApiResult } from "./result";
import type { LibraryItem, LibraryPage, LibrarySort, LibraryStatus, LibraryUpdate } from "./types";

export const TitleShortSchema = z.object({
  id: z.number(),
  type: z.enum(["movie", "show"]),
  category: z.enum(["film", "series", "anime"]),
  title_ru: z.string(),
  title_orig: z.string().nullable(),
  slug: z.string().nullable(),
  year: z.number().nullable(),
  status: z.enum(["announced", "ongoing", "ended", "released", "canceled"]),
  poster_path: z.string().nullable(),
  episodes_total: z.number().nullable(),
});

export const LibraryItemSchema = z.object({
  title: TitleShortSchema,
  status: z.enum(["planned", "on_hold", "watching", "completed", "dropped"]),
  rating: z.number().nullable(),
  is_favorite: z.boolean(),
  episodes_watched: z.number(),
  rewatch_count: z.number(),
  started_at: z.string().nullable(),
  finished_at: z.string().nullable(),
  updated_at: z.string(),
});

export const LibraryPageSchema = z.object({
  items: z.array(LibraryItemSchema),
  has_more: z.boolean(),
}) satisfies z.ZodType<LibraryPage>;

export type LibraryFilter = { status?: LibraryStatus; favorite?: boolean };

// Делится на 2, 3, 4 и 6 колонок: полная страница заканчивается ровным рядом.
const PAGE_SIZE = 24;

export async function getLibrary(
  userRef: string,
  filter: LibraryFilter,
  sort: LibrarySort,
  offset: number,
): Promise<ApiResult<LibraryPage>> {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset), sort });
  if (filter.status !== undefined) query.set("status", filter.status);
  if (filter.favorite !== undefined) query.set("favorite", String(filter.favorite));

  return getParsed(`/api/v1/users/${userRef}/library?${query}`, LibraryPageSchema);
}

export type LibraryCounts = { byStatus: Record<string, number>; favorites: number };

// Из профиля берём только счётчики. Статусов без тайтлов в byStatus может не быть.
const ProfileCountsSchema = z.object({
  stats: z.object({ library: z.record(z.string(), z.number()), favorites: z.number() }).nullable(),
});

// null — профиль скрыт от зрителя
export async function getLibraryCounts(userRef: string): Promise<ApiResult<LibraryCounts | null>> {
  const r = await getParsed(`/api/v1/users/${userRef}`, ProfileCountsSchema);
  if (r.kind === "error") return r;
  const { stats } = r.data;
  return {
    kind: "ok",
    data: stats === null ? null : { byStatus: stats.library, favorites: stats.favorites },
  };
}

// ─── изменения своей библиотеки ───

export type EntryResult =
  | { kind: "ok"; item: LibraryItem }
  | { kind: "no_episode" } // всё вышедшее просмотрено или снимать нечего
  | { kind: "error"; message: string };

// Уже добавленному тайтлу сервер поменяет только статус.
export function addEntry(titleId: number, status: LibraryStatus): Promise<EntryResult> {
  return changeEntry("PUT", `/api/v1/users/me/library/${titleId}`, { status });
}

export function updateEntry(titleId: number, body: LibraryUpdate): Promise<EntryResult> {
  return changeEntry("PATCH", `/api/v1/users/me/library/${titleId}`, body);
}

export function markNextEpisode(titleId: number): Promise<EntryResult> {
  return changeEntry("POST", `/api/v1/users/me/library/${titleId}/episodes/next`);
}

export function unmarkLastEpisode(titleId: number): Promise<EntryResult> {
  return changeEntry("DELETE", `/api/v1/users/me/library/${titleId}/episodes/last`);
}

// Отметить серию и все вышедшие до неё. Тайтл не из библиотеки сервер добавит сам
export function markUpTo(titleId: number, episodeId: number): Promise<EntryResult> {
  return changeEntry("PUT", `/api/v1/users/me/library/${titleId}/episodes/${episodeId}`);
}

// Снять отметки с серии и всех после неё
export function unmarkFrom(titleId: number, episodeId: number): Promise<EntryResult> {
  return changeEntry("DELETE", `/api/v1/users/me/library/${titleId}/episodes/${episodeId}`);
}

export async function removeEntry(titleId: number): Promise<ApiResult<null>> {
  const r = await authedRequest("DELETE", `/api/v1/users/me/library/${titleId}`);
  // 404 — уже удалили, например в другой вкладке
  if (r.kind === "ok" || (r.kind === "http_error" && r.status === 404)) {
    return { kind: "ok", data: null };
  }
  return { kind: "error", message: failureMessage(r) };
}

async function changeEntry(method: Method, url: string, body?: unknown): Promise<EntryResult> {
  const r = await authedRequest(method, url, body);
  if (r.kind === "http_error" && r.status === 409) return { kind: "no_episode" };
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = LibraryItemSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", item: parsed.data };
}
