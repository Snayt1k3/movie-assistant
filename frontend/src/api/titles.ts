import { z } from "zod";
import { authedRequest, failureMessage, getParsed } from "./authed";
import { LibraryItemSchema, TitleShortSchema } from "./library";
import type { ApiResult } from "./result";
import { ReviewSchema } from "./reviews";
import type {
  CatalogPage,
  LibraryItem,
  Review,
  TitleFull,
  TitlePage,
  TitleSearchItem,
} from "./types";

const SearchSchema = z.array(
  z.object({ title: TitleShortSchema, entry: LibraryItemSchema.nullable() }),
) satisfies z.ZodType<TitleSearchItem[]>;

// Длина запроса, которую принимает сервер
export const SEARCH_MIN = 2;
export const SEARCH_MAX = 100;

export function searchTitles(q: string): Promise<ApiResult<TitleSearchItem[]>> {
  return getParsed(`/api/v1/titles/search?${new URLSearchParams({ q, limit: "8" })}`, SearchSchema);
}

const CatalogPageSchema = z.object({
  items: z.array(
    z.object({
      title: TitleShortSchema,
      entry: LibraryItemSchema.nullable(),
      ext_rating: z.number().nullable(),
    }),
  ),
  has_more: z.boolean(),
}) satisfies z.ZodType<CatalogPage>;

const CATALOG_LIMIT = 24;

// query — фильтры каталога, см. catalogQuery
export function getCatalog(query: string, offset: number): Promise<ApiResult<CatalogPage>> {
  const params = new URLSearchParams(query);
  params.set("limit", String(CATALOG_LIMIT));
  params.set("offset", String(offset));
  return getParsed(`/api/v1/titles?${params}`, CatalogPageSchema);
}

const TitlePageSchema = z.object({
  title: TitleShortSchema.extend({
    overview: z.string().nullable(),
    runtime_min: z.number().nullable(),
    backdrop_path: z.string().nullable(),
    genres: z.array(z.string()),
    ext_rating: z.number().nullable(),
  }),
  entry: LibraryItemSchema.nullable(),
  review: ReviewSchema.nullable(), // своя рецензия
}) satisfies z.ZodType<TitlePage>;

export type TitleResult =
  | { kind: "ok"; title: TitleFull; entry: LibraryItem | null; review: Review | null }
  | { kind: "not_found" }
  | { kind: "error"; message: string };

// titleId — строка из адреса страницы, в ней может быть что угодно
export async function getTitle(titleId: string): Promise<TitleResult> {
  const r = await authedRequest("GET", `/api/v1/titles/${encodeURIComponent(titleId)}`);
  // 422 — в адресе не число
  if (r.kind === "http_error" && (r.status === 404 || r.status === 422)) {
    return { kind: "not_found" };
  }
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = TitlePageSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", ...parsed.data };
}
