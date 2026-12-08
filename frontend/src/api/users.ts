import { z } from "zod";
import { authedRequest } from "./authed";
import type { User } from "./types";

const UserSchema = z.object({
  id: z.number(),
  username: z.string().nullable(),
  email: z.string().nullable(),
  telegram_id: z.number().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  locale: z.string(),
  timezone: z.string(),
  profile_visibility: z.enum(["public", "followers", "private"]),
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
