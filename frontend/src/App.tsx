import { Navigate, Route, Routes, useLocation } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { Button } from "./components/Button";
import { AuthPage } from "./features/auth/AuthPage";
import { useSession } from "./features/auth/session";
import { HomePage } from "./features/home/HomePage";
import { LibraryPage } from "./features/library/LibraryPage";
import { ProfilePage } from "./features/profile/ProfilePage";
import { TitlePage } from "./features/title/TitlePage";

export default function App() {
  const { session, reload } = useSession();
  const location = useLocation();

  switch (session.kind) {
    case "checking":
      return null; // доли секунды: пустой фон лучше, чем мелькнувшая форма входа
    case "unavailable":
      return <Unavailable onRetry={reload} />;
    case "guest":
      return (
        <Routes>
          <Route path="/login" element={<AuthPage view="login" />} />
          <Route path="/register" element={<AuthPage view="register" />} />
          {/* С главной входят без from: сразу в библиотеку, пока главная — заглушка */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route
            path="*"
            element={
              <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
            }
          />
        </Routes>
      );
    case "authed":
      return (
        <Routes>
          <Route element={<AppLayout user={session.user} />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/library" element={<LibraryPage user={session.user} />} />
            <Route path="/title/:titleId" element={<TitlePage />} />
            <Route path="/u/:ref" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to={returnPath(location.state)} replace />} />
        </Routes>
      );
    default: {
      const _exhaustive: never = session;
      return _exhaustive;
    }
  }
}

// Куда вести после входа: на страницу, с которой гостя отправили на /login
function returnPath(state: unknown): string {
  if (typeof state === "object" && state !== null && "from" in state) {
    if (typeof state.from === "string") return state.from;
  }
  return "/library";
}

type UnavailableProps = { onRetry: () => void };

function Unavailable({ onRetry }: UnavailableProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-105 flex-col justify-center px-5">
      <h1 className="text-text font-serif text-4xl">Сервер не отвечает</h1>
      <p className="mt-3 mb-6">Вход сохранён. Проверьте интернет и попробуйте ещё раз.</p>
      <Button type="button" onClick={onRetry}>
        Повторить
      </Button>
    </main>
  );
}
