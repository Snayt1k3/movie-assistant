import type { z } from "zod";
import { refresh } from "./auth";
import { request } from "./client";
import type { Method, RawResponse } from "./client";
import type { ApiResult } from "./result";
import { getAccessToken } from "./tokens";

// Запрос от имени пользователя. Нет свежего access-токена или сервер ответил 401 —
// один раз обновляем пару и пробуем снова.
export async function authedRequest(
  method: Method,
  url: string,
  body?: unknown,
): Promise<RawResponse> {
  const token = getAccessToken();
  if (token !== null) {
    const r = await request(method, url, body, token);
    if (r.kind !== "http_error" || r.status !== 401) return r;
  }

  const fresh = await refresh();
  switch (fresh.kind) {
    case "ok":
      return request(method, url, body, fresh.accessToken);
    case "unauthorized":
      return { kind: "http_error", status: 401, body: null };
    case "unavailable":
      return { kind: "network_error", message: fresh.message };
    default: {
      const _exhaustive: never = fresh;
      return _exhaustive;
    }
  }
}

// GET с проверкой ответа по схеме
export async function getParsed<T>(url: string, schema: z.ZodType<T>): Promise<ApiResult<T>> {
  const r = await authedRequest("GET", url);
  if (r.kind !== "ok") return { kind: "error", message: failureMessage(r) };

  const parsed = schema.safeParse(r.data);
  if (!parsed.success) return { kind: "error", message: parsed.error.message };
  return { kind: "ok", data: parsed.data };
}

export function failureMessage(r: Exclude<RawResponse, { kind: "ok" }>): string {
  return r.kind === "network_error" ? r.message : `HTTP ${r.status}`;
}
