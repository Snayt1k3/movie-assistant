import { z } from "zod";
import { getParsed } from "./authed";
import { LibraryItemSchema, TitleShortSchema } from "./library";
import type { ApiResult } from "./result";
import type { CalendarItem, ReleaseItem, Releases, UpNextItem } from "./types";

const EpisodeSchema = z.object({
  id: z.number(),
  season: z.number(),
  number: z.number(),
  name: z.string().nullable(),
  air_date: z.string().nullable(), // только день: «2026-12-11»
  runtime_min: z.number().nullable(),
});

const UpNextSchema = z.array(
  z.object({
    entry: LibraryItemSchema,
    backdrop_path: z.string().nullable(),
    episode: EpisodeSchema,
    episodes_left: z.number(),
    is_new: z.boolean(),
  }),
) satisfies z.ZodType<UpNextItem[]>;

// Следующая серия каждого сериала из «Смотрю»; первыми — недавно вышедшие
export function getUpNext(): Promise<ApiResult<UpNextItem[]>> {
  return getParsed("/api/v1/users/me/up-next", UpNextSchema);
}

const CalendarSchema = z.array(
  z.object({
    title: TitleShortSchema,
    episode: EpisodeSchema,
    state: z.enum(["upcoming", "aired", "watched"]),
  }),
) satisfies z.ZodType<CalendarItem[]>;

// Выход серий с from по to включительно, даты вида «2026-12-11»
export function getCalendar(from: string, to: string): Promise<ApiResult<CalendarItem[]>> {
  return getParsed(
    `/api/v1/users/me/calendar?${new URLSearchParams({ from, to })}`,
    CalendarSchema,
  );
}

const ReleaseSchema = z.object({
  title: TitleShortSchema,
  date: z.string(), // «2026-12-11»
  season: z.number().nullable(), // у фильма — null
  library_status: LibraryItemSchema.shape.status.nullable(),
}) satisfies z.ZodType<ReleaseItem>;

const ReleasesSchema = z.object({
  recent: z.array(ReleaseSchema),
  upcoming: z.array(ReleaseSchema),
}) satisfies z.ZodType<Releases>;

// Популярные премьеры каталога: вышедшие за последний месяц и ближайшие
export function getReleases(): Promise<ApiResult<Releases>> {
  return getParsed("/api/v1/users/me/releases", ReleasesSchema);
}
