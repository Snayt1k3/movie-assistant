import { z } from "zod";
import { authedRequest } from "./authed";
import type { ApiResult } from "./result";
import type { LibraryPage, LibraryStatus } from "./types";

const TitleShortSchema = z.object({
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

const LibraryItemSchema = z.object({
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
  offset: number,
): Promise<ApiResult<LibraryPage>> {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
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

async function getParsed<T>(url: string, schema: z.ZodType<T>): Promise<ApiResult<T>> {
  const r = await authedRequest("GET", url);
  if (r.kind === "network_error") return { kind: "error", message: r.message };
  if (r.kind === "http_error") return { kind: "error", message: `HTTP ${r.status}` };

  const parsed = schema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", data: parsed.data };
}
