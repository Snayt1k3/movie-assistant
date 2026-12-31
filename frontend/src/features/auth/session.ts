import { createContext, useContext } from "react";
import type { User } from "../../api/types";

export type Session =
  | { kind: "checking" } // старт: ещё не знаем, жива ли сессия
  | { kind: "guest" }
  | { kind: "authed"; user: User }
  | { kind: "unavailable" }; // сервер не ответил; токены целы, можно повторить

export type SessionContextValue = {
  session: Session;
  reload: () => Promise<void>; // перечитать пользователя: после входа или по кнопке «Повторить»
  setUser: (user: User) => void; // пользователь изменился (сохранили профиль) — без запроса
};

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (value === null) throw new Error("useSession вызван вне SessionProvider");
  return value;
}
