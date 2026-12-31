import type { RegisterField } from "../../api/auth";
import { plural } from "../../format";

export const fieldLabels: Record<RegisterField, string> = {
  email: "Email",
  password: "Пароль",
  display_name: "Имя",
};

// code — то, что лежит в FieldErrors: "missing", "string_too_short", "value_error", "email_taken"
// undefined (ошибки нет) → undefined, чтобы результат можно было сразу отдать в <Field error>
export function fieldErrorLabel(
  field: RegisterField,
  code: string | undefined,
): string | undefined {
  if (code === undefined) return undefined;
  if (code === "email_taken") return "Этот email уже зарегистрирован";
  if (code === "missing") return "Обязательное поле";
  if (code === "value_error" && field === "email") return "Некорректный email";
  if (code === "string_too_short") {
    if (field === "password") return "Минимум 8 символов";
    if (field === "display_name") return "Введите имя";
  }
  return "Проверьте это поле"; // незнакомый код — не падаем, показываем общий текст
}

// 429: сервер подсказывает, через сколько можно пробовать снова
export function rateLimitLabel(retryAfterSec: number | null): string {
  if (retryAfterSec === null) return "Слишком много попыток. Попробуйте позже.";
  const minutes = Math.max(1, Math.ceil(retryAfterSec / 60));
  return `Слишком много попыток. Попробуйте через ${plural(minutes, ["минуту", "минуты", "минут"])}.`;
}
