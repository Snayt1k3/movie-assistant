export type RawResponse =
  | { kind: "ok"; status: number; data: unknown }
  // retryAfterSec — через сколько секунд сервер просит повторить (429)
  | { kind: "http_error"; status: number; body: unknown; retryAfterSec?: number }
  | { kind: "network_error"; message: string };

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export async function request(
  method: Method,
  url: string,
  body?: unknown, // тело запроса; `?:` — чтобы GET вызывался без третьего аргумента
  accessToken?: string,
): Promise<RawResponse> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken !== undefined) headers["Authorization"] = `Bearer ${accessToken}`;

  let res: Response;

  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    return {
      kind: "network_error",
      message: e instanceof Error ? e.message : "network error",
    };
  }

  // 204 (например, /auth/logout) приходит с пустым телом — res.json() на нём бросит.
  // Не-JSON (HTML от прокси при упавшем бэкенде) считаем недоступностью сервера, а не ответом API.
  let data: unknown;
  try {
    data = res.status !== 204 ? await res.json() : null;
  } catch {
    return { kind: "network_error", message: `non-JSON response (HTTP ${res.status})` };
  }

  if (!res.ok) {
    const retryAfter = Number(res.headers.get("Retry-After") ?? NaN);
    return {
      kind: "http_error",
      status: res.status,
      body: data,
      retryAfterSec: Number.isFinite(retryAfter) ? retryAfter : undefined,
    };
  }
  return { kind: "ok", status: res.status, data };
}
