import { z } from "zod";
import { authedRequest, failureMessage, getParsed } from "./authed";
import type { ApiResult } from "./result";
import { AuthorSchema } from "./reviews";
import type { Comment, CommentIn, CommentPage, Like } from "./types";

const CommentSchema = z.object({
  id: z.number(),
  author: AuthorSchema,
  reply_to: AuthorSchema.nullable(), // кому это ответ
  body: z.string(),
  has_spoilers: z.boolean(),
  created_at: z.string(),
  likes: z.number(),
  is_liked: z.boolean(),
  can_delete: z.boolean(),
}) satisfies z.ZodType<Comment>;

const CommentPageSchema = z.object({
  items: z.array(CommentSchema),
  has_more: z.boolean(),
}) satisfies z.ZodType<CommentPage>;

const LikeSchema = z.object({
  likes: z.number(),
  is_liked: z.boolean(),
}) satisfies z.ZodType<Like>;

// Длина комментария, которую принимает сервер
export const COMMENT_MAX = 2_000;

const PAGE_SIZE = 20;

// Старые первыми
export function getComments(reviewId: number, offset: number): Promise<ApiResult<CommentPage>> {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
  return getParsed(`/api/v1/reviews/${reviewId}/comments?${query}`, CommentPageSchema);
}

export type AddCommentResult =
  | { kind: "ok"; comment: Comment }
  | { kind: "gone" } // рецензию или комментарий, на который отвечали, удалили
  | { kind: "too_many" }
  | { kind: "error"; message: string };

export async function addComment(reviewId: number, body: CommentIn): Promise<AddCommentResult> {
  const r = await authedRequest("POST", `/api/v1/reviews/${reviewId}/comments`, body);
  if (r.kind === "http_error" && r.status === 404) return { kind: "gone" };
  if (r.kind === "http_error" && r.status === 429) return { kind: "too_many" };
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = CommentSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", comment: parsed.data };
}

export async function deleteComment(commentId: number): Promise<ApiResult<null>> {
  const r = await authedRequest("DELETE", `/api/v1/comments/${commentId}`);
  // 404 — уже удалили, например в другой вкладке
  if (r.kind === "ok" || (r.kind === "http_error" && r.status === 404)) {
    return { kind: "ok", data: null };
  }
  return { kind: "error", message: failureMessage(r) };
}

export function likeReview(reviewId: number, liked: boolean): Promise<ApiResult<Like>> {
  return like(`/api/v1/reviews/${reviewId}/like`, liked);
}

export function likeComment(commentId: number, liked: boolean): Promise<ApiResult<Like>> {
  return like(`/api/v1/comments/${commentId}/like`, liked);
}

async function like(url: string, liked: boolean): Promise<ApiResult<Like>> {
  const r = await authedRequest(liked ? "PUT" : "DELETE", url);
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = LikeSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", data: parsed.data };
}
