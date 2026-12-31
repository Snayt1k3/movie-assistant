import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link } from "react-router";
import { changePassword } from "../../api/account";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { Field } from "../../components/Field";
import { fieldErrorLabel, rateLimitLabel } from "../auth/labels";
import { NewPasswordSchema } from "../auth/schema";

type Errors = { current?: string; next?: string };

type Status = { kind: "idle" } | { kind: "saving" } | { kind: "failed"; text: string };

type Props = {
  email: string;
  onChanged: () => void;
  onClose: () => void;
};

export function ChangePasswordDialog({ email, onChanged, onClose }: Props) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.kind === "saving") return;
    const parsed = NewPasswordSchema.safeParse(next);
    if (current === "" || !parsed.success) {
      setErrors({
        current: current === "" ? "Введите текущий пароль" : undefined,
        next: fieldErrorLabel("password", parsed.error?.issues[0].message),
      });
      return;
    }

    setErrors({});
    setStatus({ kind: "saving" });
    const r = await changePassword({ current_password: current, new_password: parsed.data });
    switch (r.kind) {
      case "ok":
        onChanged();
        return;
      case "wrong_password":
        setErrors({ current: "Неверный пароль" });
        setStatus({ kind: "idle" });
        return;
      case "rate_limited":
        setStatus({ kind: "failed", text: rateLimitLabel(r.retryAfterSec) });
        return;
      case "unavailable":
        console.error(r.message);
        setStatus({ kind: "failed", text: "Не удалось сменить пароль. Попробуйте ещё раз." });
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  return (
    <Dialog labelledBy="change-password-title" size="sm" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5 p-6 sm:p-7">
        <h2 id="change-password-title" className="text-text font-serif text-[32px] leading-none">
          Сменить пароль
        </h2>
        {/* По этому полю менеджер паролей понимает, какую запись обновить */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <div>
          <Field
            label="Текущий пароль"
            name="current_password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value);
              setErrors((prev) => ({ ...prev, current: undefined }));
            }}
            error={errors.current}
          />
          <Link
            to="/forgot-password"
            className="text-accent hover:text-accent-hover focus-visible:outline-accent mt-2 inline-block rounded-sm py-1 text-sm font-semibold focus-visible:outline-2"
          >
            Не помню пароль
          </Link>
        </div>
        <Field
          label="Новый пароль"
          name="new_password"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => {
            setNext(e.target.value);
            setErrors((prev) => ({ ...prev, next: undefined }));
          }}
          hint="Минимум 8 символов. На других устройствах придётся войти заново"
          error={errors.next}
        />
        {status.kind === "failed" && (
          <p role="alert" className="text-danger text-sm">
            {status.text}
          </p>
        )}
        <div className="flex flex-col gap-3">
          <Button type="submit" disabled={status.kind === "saving"}>
            {status.kind === "saving" ? "Сохраняем…" : "Сменить пароль"}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Отмена
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
