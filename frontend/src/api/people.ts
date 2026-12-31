import { z } from "zod";
import { getParsed } from "./authed";
import type { ApiResult } from "./result";
import { AuthorSchema } from "./reviews";
import type { UserListPage } from "./types";

const UserListPageSchema = z.object({
  items: z.array(AuthorSchema.extend({ is_following: z.boolean() })),
  has_more: z.boolean(),
}) satisfies z.ZodType<UserListPage>;

const PAGE_SIZE = 20;

export type FollowList = "followers" | "following";

// Откуда брать людей: адрес без страницы. Строка, чтобы списки было легко сравнивать

// Поиск по @имени и имени. Себя и скрытых профилей в ответе нет
export function searchSource(q: string): string {
  return `/api/v1/users?${new URLSearchParams({ q })}`;
}

// Подписчики или подписки человека, новые первыми
export function followSource(userId: number, list: FollowList): string {
  return `/api/v1/users/${userId}/${list}`;
}

export function getPeople(source: string, offset: number): Promise<ApiResult<UserListPage>> {
  const page = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
  return getParsed(`${source}${source.includes("?") ? "&" : "?"}${page}`, UserListPageSchema);
}
