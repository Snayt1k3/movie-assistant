import { useState } from "react";
import type { SubmitEvent } from "react";
import { forgotPassword } from "../../api/account";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { AuthMessage } from "./AuthMessage";
import { fieldErrorLabel, fieldLabels, rateLimitLabel } from "./labels";
import { ForgotSchema } from "./schema";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "sent"; email: string }
  | { kind: "invalid" }
  | { kind: "failed"; text: string };

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = ForgotSchema.safeParse({ email });
    if (!parsed.success) {
      setStatus({ kind: "invalid" });
      return;
    }

    setStatus({ kind: "submitting" });
    const r = await forgotPassword(parsed.data.email);
    switch (r.kind) {
      case "ok":
        setStatus({ kind: "sent", email: parsed.data.email });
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

  if (status.kind === "sent") {
    return (
      <AuthMessage tone="info">
        Если адрес <span className="text-text font-semibold break-all">{status.email}</span>{" "}
        зарегистрирован, на него придёт письмо со ссылкой. Она действует час. Не видно письма —
        проверьте «Спам».
      </AuthMessage>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
      <Field
        label={fieldLabels.email}
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        hint="Пришлём ссылку, по которой можно задать новый пароль"
        error={status.kind === "invalid" ? fieldErrorLabel("email", "value_error") : undefined}
      />
      {status.kind === "failed" && <AuthMessage>{status.text}</AuthMessage>}
      <Button type="submit" disabled={status.kind === "submitting"}>
        {status.kind === "submitting" ? "Отправляем…" : "Отправить ссылку"}
      </Button>
    </form>
  );
}
