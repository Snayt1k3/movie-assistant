import { authedRequest, failureMessage } from "./authed";
import { storeTokens } from "./auth";
import { request } from "./client";
import type { RawResponse } from "./client";
import { clearTokens } from "./tokens";
import type { ChangePasswordIn } from "./types";

type Failure = Exclude<RawResponse, { kind: "ok" }>;

type RateLimited = { kind: "rate_limited"; retryAfterSec: number | null };
type Unavailable = { kind: "unavailable"; message: string };

// Общие для всех запросов неудачи: слишком часто или сервер не ответил
function failure(r: Failure): RateLimited | Unavailable {
  if (r.kind === "http_error" && r.status === 429) {
    return { kind: "rate_limited", retryAfterSec: r.retryAfterSec ?? null };
  }
  return { kind: "unavailable", message: failureMessage(r) };
}

export type SendResult = { kind: "ok" } | RateLimited | Unavailable;

// ok — и когда такого адреса нет: сервер этого не сообщает
export async function forgotPassword(email: string): Promise<SendResult> {
  const r = await request("POST", "/api/v1/auth/password/forgot", { email });
  return r.kind === "ok" ? { kind: "ok" } : failure(r);
}

export async function resendVerification(): Promise<SendResult> {
  const r = await authedRequest("POST", "/api/v1/auth/email/resend");
  return r.kind === "ok" ? { kind: "ok" } : failure(r);
}

export type LinkResult = { kind: "ok" } | { kind: "invalid_link" } | RateLimited | Unavailable;

// После успеха пользователь уже вошёл: сервер сразу отдаёт новую пару токенов
export async function resetPassword(token: string, password: string): Promise<LinkResult> {
  const r = await request("POST", "/api/v1/auth/password/reset", { token, password });
  if (r.kind === "ok") {
    return storeTokens(r.data)
      ? { kind: "ok" }
      : { kind: "unavailable", message: "bad token response" };
  }
  if (r.kind === "http_error" && r.status === 400) return { kind: "invalid_link" };
  return failure(r);
}

export type ChangePasswordResult =
  { kind: "ok" } | { kind: "wrong_password" } | RateLimited | Unavailable;

// Прежние токены сервер отзывает и сразу отдаёт новую пару: на этом устройстве вход сохраняется
export async function changePassword(body: ChangePasswordIn): Promise<ChangePasswordResult> {
  const r = await authedRequest("POST", "/api/v1/auth/password/change", body);
  if (r.kind === "ok") {
    return storeTokens(r.data)
      ? { kind: "ok" }
      : { kind: "unavailable", message: "bad token response" };
  }
  if (r.kind === "http_error" && r.status === 403) return { kind: "wrong_password" };
  return failure(r);
}

// Ссылка срабатывает один раз, а эффект в dev запускается дважды: второй вызов
// с тем же токеном получает ответ первого
const verifications = new Map<string, Promise<LinkResult>>();

export function verifyEmail(token: string): Promise<LinkResult> {
  const started = verifications.get(token);
  if (started !== undefined) return started;
  const result = doVerify(token).then((r) => {
    // не дошло до сервера — можно пробовать снова
    if (r.kind === "unavailable") verifications.delete(token);
    return r;
  });
  verifications.set(token, result);
  return result;
}

async function doVerify(token: string): Promise<LinkResult> {
  const r = await request("POST", "/api/v1/auth/email/verify", { token });
  if (r.kind === "ok") return { kind: "ok" };
  // 422 — вместо токена пустая строка или мусор
  if (r.kind === "http_error" && (r.status === 400 || r.status === 422)) {
    return { kind: "invalid_link" };
  }
  return failure(r);
}

export type DeleteResult = { kind: "ok" } | { kind: "wrong_password" } | RateLimited | Unavailable;

export async function deleteAccount(password: string): Promise<DeleteResult> {
  const r = await authedRequest("DELETE", "/api/v1/users/me", { password });
  if (r.kind === "ok") {
    clearTokens(); // сессия сразу становится гостевой
    return { kind: "ok" };
  }
  if (r.kind === "http_error" && r.status === 403) return { kind: "wrong_password" };
  return failure(r);
}
