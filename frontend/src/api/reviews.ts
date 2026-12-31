import { z } from "zod";
import { authedRequest, failureMessage, getParsed } from "./authed";
import { LibraryItemSchema, TitleShortSchema } from "./library";
import type { ApiResult } from "./result";
import type { Review, ReviewPage, ReviewPut, ReviewSaved, UserShort } from "./types";

export const AuthorSchema = z.object({
  id: z.number(),
  username: z.string().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  is_pro: z.boolean(),
}) satisfies z.ZodType<UserShort>;

export const ReviewSchema = z.object({
  id: z.number(),
  author: AuthorSchema,
  title: TitleShortSchema,
  body: z.string(),
  has_spoilers: z.boolean(),
  visibility: z.enum(["public", "followers", "private"]),
  rating: z.number().nullable(), // оценка автора в его библиотеке
  created_at: z.string(),
  edited_at: z.string().nullable(),
  likes: z.number(),
  comments: z.number(),
  is_liked: z.boolean(), // лайк зрителя
}) satisfies z.ZodType<Review>;

const ReviewPageSchema = z.object({
  items: z.array(ReviewSchema),
  has_more: z.boolean(),
}) satisfies z.ZodType<ReviewPage>;

const ReviewSavedSchema = z.object({
  review: ReviewSchema,
  entry: LibraryItemSchema.nullable(),
}) satisfies z.ZodType<ReviewSaved>;

// Длина текста, которую принимает сервер
export const REVIEW_MAX = 20_000;

const PAGE_SIZE = 12;

function pageQuery(offset: number): URLSearchParams {
  return new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
}

// Чужие рецензии на тайтл; свою сервер отдаёт вместе со страницей тайтла
export function getTitleReviews(titleId: number, offset: number): Promise<ApiResult<ReviewPage>> {
  return getParsed(`/api/v1/titles/${titleId}/reviews?${pageQuery(offset)}`, ReviewPageSchema);
}

export function getUserReviews(userRef: string, offset: number): Promise<ApiResult<ReviewPage>> {
  return getParsed(`/api/v1/users/${userRef}/reviews?${pageQuery(offset)}`, ReviewPageSchema);
}

// rating пишется в библиотеку: без ключа не меняется, null стирает.
// Тайтла нет в библиотеке и оценка поставлена — сервер добавит его как «просмотрено».
export async function saveReview(
  titleId: number,
  body: ReviewPut,
): Promise<ApiResult<ReviewSaved>> {
  const r = await authedRequest("PUT", `/api/v1/users/me/reviews/${titleId}`, body);
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = ReviewSavedSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", data: parsed.data };
}

export async function deleteReview(titleId: number): Promise<ApiResult<null>> {
  const r = await authedRequest("DELETE", `/api/v1/users/me/reviews/${titleId}`);
  // 404 — уже удалили, например в другой вкладке
  if (r.kind === "ok" || (r.kind === "http_error" && r.status === 404)) {
    return { kind: "ok", data: null };
  }
  return { kind: "error", message: failureMessage(r) };
}
