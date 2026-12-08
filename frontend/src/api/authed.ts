import { refresh } from "./auth";
import { request } from "./client";
import type { Method, RawResponse } from "./client";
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
