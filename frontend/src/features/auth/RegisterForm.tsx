import { useState } from "react";
import type { ChangeEvent, SubmitEvent } from "react";
import { register } from "../../api/auth";
import type { FieldErrors } from "../../api/auth";
import type { RegisterIn } from "../../api/types";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { fieldErrorLabel, fieldLabels, rateLimitLabel } from "./labels";
import { RegisterSchema, toFieldErrors } from "./schema";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "invalid"; fields: FieldErrors }
  | { kind: "rate_limited"; retryAfterSec: number | null }
  | { kind: "failed" };

type Props = { onSuccess: () => void };

const empty: RegisterIn = { email: "", password: "", display_name: "" };

export function RegisterForm({ onSuccess }: Props) {
  const [values, setValues] = useState<RegisterIn>(empty);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.currentTarget;
    setValues((prev) => ({ ...prev, [name]: value }));
  }
  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = RegisterSchema.safeParse(values);
    if (!parsed.success) {
      setStatus({ kind: "invalid", fields: toFieldErrors(parsed.error) });
      return; // на сервер не идём
    }

    setStatus({ kind: "submitting" });
    const r = await register(parsed.data);

    switch (r.kind) {
      case "ok":
        onSuccess();
        return;
      case "invalid":
        setStatus({ kind: "invalid", fields: r.fields });
        return;
      case "rate_limited":
        setStatus(r);
        return;
      case "unavailable":
        console.error(r.message); // подробности — для разработчика, не для пользователя
        setStatus({ kind: "failed" });
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  // ошибки полей есть только в статусе "invalid"; в остальных — пустой объект
  const errors: FieldErrors = status.kind === "invalid" ? status.fields : {};

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Field
        label={fieldLabels.email}
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={handleChange}
        error={fieldErrorLabel("email", errors.email)}
      />
      <Field
        label={fieldLabels.display_name}
        name="display_name"
        type="text"
        autoComplete="nickname"
        value={values.display_name}
        onChange={handleChange}
        error={fieldErrorLabel("display_name", errors.display_name)}
      />
      <Field
        label={fieldLabels.password}
        name="password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={handleChange}
        hint="Минимум 8 символов"
        error={fieldErrorLabel("password", errors.password)}
      />

      {status.kind === "rate_limited" && (
        <p role="alert" className="text-danger text-sm">
          {rateLimitLabel(status.retryAfterSec)}
        </p>
      )}

      {status.kind === "failed" && (
        <p role="alert" className="text-danger text-sm">
          Не удалось зарегистрироваться: сервер не отвечает. Попробуйте ещё раз через минуту.
        </p>
      )}

      <Button type="submit" disabled={status.kind === "submitting"}>
        {status.kind === "submitting" ? "Регистрируем…" : "Зарегистрироваться"}
      </Button>
    </form>
  );
}
