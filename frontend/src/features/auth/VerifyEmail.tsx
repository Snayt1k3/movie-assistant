import { useEffect, useState } from "react";
import { verifyEmail } from "../../api/account";
import type { LinkResult } from "../../api/account";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { AuthMessage } from "./AuthMessage";
import { useSession } from "./session";

type Props = { token: string };

// Открыли ссылку из письма. Войти для этого не нужно: письмо могли открыть на другом устройстве
export function VerifyEmail({ token }: Props) {
  const { session, reload } = useSession();
  const [result, setResult] = useState<LinkResult | null>(null); // null — проверяем
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    verifyEmail(token).then((r) => {
      if (cancelled) return;
      if (r.kind === "unavailable") console.error(r.message);
      setResult(r);
      if (r.kind === "ok") void reload(); // в профиле пропадёт просьба подтвердить почту
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload новый на каждом рендере
  }, [token, attempt]);

  if (result === null) return <AuthMessage tone="info">Проверяем ссылку…</AuthMessage>;

  const authed = session.kind === "authed";
  switch (result.kind) {
    case "ok":
      return (
        <div className="space-y-6">
          <AuthMessage tone="info">Почта подтверждена. Спасибо!</AuthMessage>
          <div className="flex flex-col">
            <ButtonLink to={authed ? "/" : "/login"}>{authed ? "На главную" : "Войти"}</ButtonLink>
          </div>
        </div>
      );
    case "invalid_link":
      return (
        <div className="space-y-6">
          <AuthMessage tone="info">
            Ссылка больше не действует: она работает двое суток и только один раз. Новую можно
            запросить в своём профиле.
          </AuthMessage>
          <div className="flex flex-col">
            <ButtonLink to={authed ? "/" : "/login"}>{authed ? "На главную" : "Войти"}</ButtonLink>
          </div>
        </div>
      );
    case "rate_limited":
    case "unavailable":
      return (
        <div className="space-y-5">
          <AuthMessage>Сервер не отвечает. Попробуйте ещё раз.</AuthMessage>
          <Button
            type="button"
            onClick={() => {
              setResult(null);
              setAttempt((n) => n + 1);
            }}
          >
            Повторить
          </Button>
        </div>
      );
    default: {
      const _exhaustive: never = result;
      return _exhaustive;
    }
  }
}
