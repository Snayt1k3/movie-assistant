import { z } from "zod";
import { getParsed } from "./authed";
import { LibraryItemSchema, TitleShortSchema } from "./library";
import type { ApiResult } from "./result";
import type { CalendarItem, UpNextItem } from "./types";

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

// Следующая серия каждого сериала из «Смотрю»; первым — что смотреть прямо сейчас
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
