import { z } from "zod";
import { getParsed } from "./authed";
import { TitleShortSchema } from "./library";
import type { ApiResult } from "./result";
import { AuthorSchema, ReviewSchema } from "./reviews";
import type { FeedPage } from "./types";

const eventFields = { id: z.number(), actor: AuthorSchema, created_at: z.string() };
const EpisodeRefSchema = z.object({ season: z.number(), number: z.number() });

const FeedItemSchema = z.discriminatedUnion("kind", [
  z.object({
    ...eventFields,
    kind: z.literal("watched_episode"),
    title: TitleShortSchema,
    first: EpisodeRefSchema, // от какой до какой серии
    last: EpisodeRefSchema,
  }),
  z.object({
    ...eventFields,
    kind: z.literal("completed"),
    title: TitleShortSchema,
    rating: z.number().nullable(),
  }),
  z.object({
    ...eventFields,
    kind: z.literal("rated"),
    title: TitleShortSchema,
    rating: z.number(),
  }),
  z.object({
    ...eventFields,
    kind: z.literal("reviewed"),
    review: ReviewSchema,
    backdrop_path: z.string().nullable(),
  }),
  z.object({
    ...eventFields,
    kind: z.literal("planned"),
    titles: z.array(TitleShortSchema), // первые несколько из total
    total: z.number(),
  }),
]);

const FeedPageSchema = z.object({
  items: z.array(FeedItemSchema),
  next_cursor: z.string().nullable(), // null — дальше ничего нет
}) satisfies z.ZodType<FeedPage>;

// filters — см. feedQuery
export function getFeed(filters: string, cursor: string | null): Promise<ApiResult<FeedPage>> {
  const query = new URLSearchParams(filters);
  query.set("limit", "20");
  if (cursor !== null) query.set("cursor", cursor);
  return getParsed(`/api/v1/users/me/feed?${query}`, FeedPageSchema);
}
