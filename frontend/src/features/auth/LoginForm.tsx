import { useState } from "react";
import type { ChangeEvent, SubmitEvent } from "react";
import { login } from "../../api/auth";
import type { FieldErrors } from "../../api/auth";
import type { LoginIn } from "../../api/types";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { fieldErrorLabel, fieldLabels, rateLimitLabel } from "./labels";
import { LoginSchema, toFieldErrors } from "./schema";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "invalid"; fields: FieldErrors }
  | { kind: "bad_credentials" }
  | { kind: "rate_limited"; retryAfterSec: number | null }
  | { kind: "failed" };

type Props = { onSuccess: () => void };

const empty: LoginIn = { email: "", password: "" };

export function LoginForm({ onSuccess }: Props) {
  const [values, setValues] = useState<LoginIn>(empty);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.currentTarget;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = LoginSchema.safeParse(values);
    if (!parsed.success) {
      setStatus({ kind: "invalid", fields: toFieldErrors(parsed.error) });
      return; // на сервер не идём
    }

    setStatus({ kind: "submitting" });
    const r = await login(parsed.data);

    switch (r.kind) {
      case "ok":
        onSuccess();
        return;
      case "bad_credentials":
        setStatus({ kind: "bad_credentials" });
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
        label={fieldLabels.password}
        name="password"
        type="password"
        autoComplete="current-password"
        value={values.password}
        onChange={handleChange}
        error={fieldErrorLabel("password", errors.password)}
      />

      {/* 401 не привязан к полю: сервер не говорит, что именно неверно (защита от перебора email) */}
      {status.kind === "bad_credentials" && (
        <p role="alert" className="text-danger text-sm">
          Неверный email или пароль
        </p>
      )}

      {status.kind === "rate_limited" && (
        <p role="alert" className="text-danger text-sm">
          {rateLimitLabel(status.retryAfterSec)}
        </p>
      )}

      {status.kind === "failed" && (
        <p role="alert" className="text-danger text-sm">
          Не удалось войти: сервер не отвечает. Попробуйте ещё раз через минуту.
        </p>
      )}

      <Button type="submit" disabled={status.kind === "submitting"}>
        {status.kind === "submitting" ? "Входим…" : "Войти"}
      </Button>
    </form>
  );
}
