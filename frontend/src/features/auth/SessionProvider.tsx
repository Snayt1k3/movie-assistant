import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { clearTokens, onTokensCleared } from "../../api/tokens";
import type { User } from "../../api/types";
import { getMe } from "../../api/users";
import { SessionContext } from "./session";
import type { Session } from "./session";

async function loadSession(): Promise<Session> {
  const r = await getMe(); // access-токена после перезагрузки нет → внутри сработает refresh
  switch (r.kind) {
    case "ok":
      return { kind: "authed", user: r.user };
    case "unauthorized":
      clearTokens();
      return { kind: "guest" };
    case "unavailable":
      console.error(r.message);
      return { kind: "unavailable" };
    default: {
      const _exhaustive: never = r;
      return _exhaustive;
    }
  }
}

type Props = { children: ReactNode };

export function SessionProvider({ children }: Props) {
  const [session, setSession] = useState<Session>({ kind: "checking" });

  useEffect(() => {
    let cancelled = false;
    // Выход или мёртвый refresh-токен в любом запросе → сразу гость.
    const unsubscribe = onTokensCleared(() => setSession({ kind: "guest" }));
    loadSession().then((next) => {
      if (!cancelled) setSession(next);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  async function reload() {
    // После входа остаёмся на форме, пока грузится пользователь; с экрана ошибки уходим в ожидание.
    setSession((prev) => (prev.kind === "unavailable" ? { kind: "checking" } : prev));
    setSession(await loadSession());
  }

  function setUser(user: User) {
    setSession((prev) => (prev.kind === "authed" ? { kind: "authed", user } : prev));
  }

  return <SessionContext value={{ session, reload, setUser }}>{children}</SessionContext>;
}
