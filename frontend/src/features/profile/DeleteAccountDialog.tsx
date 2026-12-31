import { useState } from "react";
import type { SubmitEvent } from "react";
import { deleteAccount } from "../../api/account";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { Field } from "../../components/Field";
import { rateLimitLabel } from "../auth/labels";

type Status = { kind: "idle" } | { kind: "deleting" } | { kind: "failed"; text: string };

type Props = { onClose: () => void };

// После удаления закрывать окно не нужно: сессия кончилась, App показывает вход
export function DeleteAccountDialog({ onClose }: Props) {
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.kind === "deleting") return;
    if (password === "") {
      setPasswordError("Введите пароль");
      return;
    }

    setPasswordError(undefined);
    setStatus({ kind: "deleting" });
    const r = await deleteAccount(password);
    switch (r.kind) {
      case "ok":
        return;
      case "wrong_password":
        setPasswordError("Неверный пароль");
        setStatus({ kind: "idle" });
        return;
      case "rate_limited":
        setStatus({ kind: "failed", text: rateLimitLabel(r.retryAfterSec) });
        return;
      case "unavailable":
        console.error(r.message);
        setStatus({ kind: "failed", text: "Не удалось удалить аккаунт. Попробуйте ещё раз." });
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  return (
    <Dialog labelledBy="delete-account-title" size="sm" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5 p-6 sm:p-7">
        <h2 id="delete-account-title" className="text-text font-serif text-[32px] leading-none">
          Удалить аккаунт?
        </h2>
        <p className="text-[15px] leading-relaxed">
          Профиль, библиотека, отметки серий, рецензии и подписки удалятся сразу. Восстановить их
          будет нельзя.
        </p>
        <Field
          label="Пароль"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setPasswordError(undefined);
          }}
          error={passwordError}
        />
        {status.kind === "failed" && (
          <p role="alert" className="text-danger text-sm">
            {status.text}
          </p>
        )}
        <div className="flex flex-col gap-3">
          <Button type="button" onClick={onClose}>
            Оставить
          </Button>
          <button
            type="submit"
            disabled={status.kind === "deleting"}
            className="rounded-control text-danger focus-visible:outline-accent h-13 w-full cursor-pointer text-[15px] font-bold hover:bg-white/5 focus-visible:outline-2 disabled:cursor-default disabled:opacity-60"
          >
            {status.kind === "deleting" ? "Удаляем…" : "Удалить навсегда"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
