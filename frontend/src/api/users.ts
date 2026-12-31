import { z } from "zod";
import { authedRequest } from "./authed";
import { failureMessage } from "./authed";
import type { User, UserUpdate } from "./types";

export const UserSchema = z.object({
  id: z.number(),
  username: z.string().nullable(),
  email: z.string().nullable(),
  telegram_id: z.number().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  locale: z.string(),
  timezone: z.string(),
  profile_visibility: z.enum(["public", "followers", "private"]),
  notify_releases: z.boolean(),
  is_pro: z.boolean(),
}) satisfies z.ZodType<User>;

export type MeResult =
  { kind: "ok"; user: User } | { kind: "unauthorized" } | { kind: "unavailable"; message: string };

export async function getMe(): Promise<MeResult> {
  const r = await authedRequest("GET", "/api/v1/users/me");
  switch (r.kind) {
    case "network_error":
      return { kind: "unavailable", message: r.message };
    case "http_error":
      if (r.status === 401) return { kind: "unauthorized" };
      return { kind: "unavailable", message: `HTTP ${r.status}` };
    case "ok": {
      const parsed = UserSchema.safeParse(r.data);
      if (!parsed.success) return { kind: "unavailable", message: parsed.error.message };
      return { kind: "ok", user: parsed.data };
    }
    default: {
      const _exhaustive: never = r;
      return _exhaustive;
    }
  }
}

export type UpdateMeResult =
  | { kind: "ok"; user: User }
  | { kind: "username_taken" }
  // 422: поле, которое сервер не принял (body.<поле>). Обычно ловится ещё в форме
  | { kind: "invalid"; fields: string[] }
  | { kind: "error"; message: string };

// Частичное обновление: сервер меняет только переданные поля
export async function updateMe(body: UserUpdate): Promise<UpdateMeResult> {
  const r = await authedRequest("PATCH", "/api/v1/users/me", body);
  if (r.kind === "http_error" && r.status === 409) return { kind: "username_taken" };
  if (r.kind === "http_error" && r.status === 422)
    return { kind: "invalid", fields: invalidFields(r.body) };
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = UserSchema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", user: parsed.data };
}

const ValidationBodySchema = z.object({
  detail: z.array(z.object({ loc: z.array(z.union([z.string(), z.number()])) })),
});

// {"detail": [{"loc": ["body", "username"], ...}]} → ["username"]
function invalidFields(body: unknown): string[] {
  const parsed = ValidationBodySchema.safeParse(body);
  if (!parsed.success) return [];
  return parsed.data.detail.map((item) => String(item.loc[1] ?? item.loc[0] ?? ""));
}
