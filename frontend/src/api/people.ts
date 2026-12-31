import { z } from "zod";
import { getParsed } from "./authed";
import type { ApiResult } from "./result";
import { AuthorSchema } from "./reviews";
import type { UserSearchPage } from "./types";

const UserSearchPageSchema = z.object({
  items: z.array(AuthorSchema.extend({ is_following: z.boolean() })),
  has_more: z.boolean(),
}) satisfies z.ZodType<UserSearchPage>;

const PAGE_SIZE = 20;

// Поиск по @имени и имени. Себя и скрытых профилей в ответе нет
export function searchPeople(q: string, offset: number): Promise<ApiResult<UserSearchPage>> {
  const query = new URLSearchParams({ q, limit: String(PAGE_SIZE), offset: String(offset) });
  return getParsed(`/api/v1/users?${query}`, UserSearchPageSchema);
}
