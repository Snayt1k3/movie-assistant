import { useState } from "react";
import type { SubmitEvent } from "react";
import { resetPassword } from "../../api/account";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { Field } from "../../components/Field";
import { AuthMessage } from "./AuthMessage";
import { fieldErrorLabel, rateLimitLabel } from "./labels";
import { NewPasswordSchema } from "./schema";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "invalid"; code: string }
  | { kind: "invalid_link" }
  | { kind: "failed"; text: string };

type Props = { token: string; onSuccess: () => void };

export function ResetPasswordForm({ token, onSuccess }: Props) {
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>(
    token === "" ? { kind: "invalid_link" } : { kind: "idle" },
  );

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = NewPasswordSchema.safeParse(password);
    if (!parsed.success) {
      setStatus({ kind: "invalid", code: parsed.error.issues[0].message });
      return;
    }

    setStatus({ kind: "submitting" });
    const r = await resetPassword(token, parsed.data);
    switch (r.kind) {
      case "ok":
        onSuccess();
        return;
      case "invalid_link":
        setStatus({ kind: "invalid_link" });
        return;
      case "rate_limited":
        setStatus({ kind: "failed", text: rateLimitLabel(r.retryAfterSec) });
        return;
      case "unavailable":
        console.error(r.message);
        setStatus({ kind: "failed", text: "Сервер не отвечает. Попробуйте ещё раз через минуту." });
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  if (status.kind === "invalid_link") {
    return (
      <div className="space-y-6">
        <AuthMessage tone="info">
          Ссылка больше не действует: она работает час и только один раз. Запросите новую.
        </AuthMessage>
        <div className="flex flex-col">
          <ButtonLink to="/forgot-password">Запросить ссылку</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
      <Field
        label="Новый пароль"
        name="password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint="Минимум 8 символов. На других устройствах придётся войти заново"
        error={status.kind === "invalid" ? fieldErrorLabel("password", status.code) : undefined}
      />
      {status.kind === "failed" && <AuthMessage>{status.text}</AuthMessage>}
      <Button type="submit" disabled={status.kind === "submitting"}>
        {status.kind === "submitting" ? "Сохраняем…" : "Сохранить и войти"}
      </Button>
    </form>
  );
}
