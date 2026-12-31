import { z } from "zod";
import { getParsed } from "./authed";
import type { ApiResult } from "./result";
import type { Season, SeasonEpisode } from "./types";

export const EpisodeSchema = z.object({
  id: z.number(),
  season: z.number(),
  number: z.number(),
  name: z.string().nullable(),
  air_date: z.string().nullable(), // только день: «2026-12-11»
  runtime_min: z.number().nullable(),
});

const SeasonsSchema = z.array(
  z.object({
    season: z.number(),
    episodes: z.number(),
    aired: z.number(),
    watched: z.number(),
  }),
) satisfies z.ZodType<Season[]>;

const SeasonEpisodesSchema = z.array(
  z.object({ episode: EpisodeSchema, state: z.enum(["upcoming", "aired", "watched"]) }),
) satisfies z.ZodType<SeasonEpisode[]>;

export function getSeasons(titleId: number): Promise<ApiResult<Season[]>> {
  return getParsed(`/api/v1/titles/${titleId}/seasons`, SeasonsSchema);
}

// Все серии сезона: у ежедневных шоу их бывает несколько тысяч
export function getSeasonEpisodes(
  titleId: number,
  season: number,
): Promise<ApiResult<SeasonEpisode[]>> {
  return getParsed(`/api/v1/titles/${titleId}/seasons/${season}`, SeasonEpisodesSchema);
}
