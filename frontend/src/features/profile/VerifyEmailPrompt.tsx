import { useState } from "react";
import { resendVerification } from "../../api/account";
import { Button } from "../../components/Button";
import { rateLimitLabel } from "../auth/labels";

type Props = { email: string; notify: (text: string) => void };

// В своём профиле, пока почта не подтверждена
export function VerifyEmailPrompt({ email, notify }: Props) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  async function send() {
    setStatus("sending");
    const r = await resendVerification();
    switch (r.kind) {
      case "ok":
        setStatus("sent");
        notify("Письмо отправлено.");
        return;
      case "rate_limited":
        setStatus("idle");
        notify(rateLimitLabel(r.retryAfterSec));
        return;
      case "unavailable":
        console.error(r.message);
        setStatus("idle");
        notify("Не удалось отправить письмо.");
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  return (
    <section className="bg-surface rounded-card mb-5 flex flex-col items-start gap-4 p-5 ring-1 ring-white/6 ring-inset sm:flex-row sm:items-center sm:gap-5 sm:px-6 lg:mb-8">
      <span
        aria-hidden="true"
        className="bg-accent/12 text-accent ring-accent/35 grid size-12 shrink-0 place-items-center rounded-full ring-1 ring-inset"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5.5"
        >
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-10 6L2 7" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-text text-base font-bold">Подтвердите почту</h2>
        <p className="mt-1 text-sm leading-relaxed break-words">
          Откройте ссылку из письма на {email}. Если забудете пароль, на этот адрес придёт ссылка
          для сброса.
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        fullWidth={false}
        disabled={status !== "idle"}
        onClick={() => void send()}
      >
        {status === "sent" ? "Отправлено" : "Отправить ещё раз"}
      </Button>
    </section>
  );
}
