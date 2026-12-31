import { Navigate, Route, Routes, useLocation } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { Button } from "./components/Button";
import { AuthPage } from "./features/auth/AuthPage";
import { useSession } from "./features/auth/session";
import { CatalogPage } from "./features/catalog/CatalogPage";
import { FeedPage } from "./features/feed/FeedPage";
import { HomePage } from "./features/home/HomePage";
import { LibraryPage } from "./features/library/LibraryPage";
import { PeoplePage } from "./features/people/PeoplePage";
import { ProfilePage } from "./features/profile/ProfilePage";
import { TitlePage } from "./features/title/TitlePage";

export default function App() {
  const { session, reload } = useSession();
  const location = useLocation();

  switch (session.kind) {
    case "checking":
      return null; // доли секунды: пустой фон лучше, чем мелькнувшая форма входа
    case "unavailable":
      return <Unavailable onRetry={() => void reload()} />;
    case "guest":
      return (
        <Routes>
          <Route path="/login" element={<AuthPage view="login" />} />
          <Route path="/register" element={<AuthPage view="register" />} />
          <Route path="/forgot-password" element={<AuthPage view="forgot" />} />
          <Route path="/reset-password" element={<AuthPage view="reset" />} />
          <Route path="/verify-email" element={<AuthPage view="verify" />} />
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
            <Route path="/" element={<HomePage user={session.user} />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/feed" element={<FeedPage user={session.user} />} />
            <Route path="/library" element={<LibraryPage user={session.user} />} />
            <Route path="/people" element={<PeoplePage />} />
            <Route path="/title/:titleId" element={<TitlePage />} />
            <Route path="/u/:ref" element={<ProfilePage />} />
          </Route>
          {/* Ссылку из письма могли открыть, не выходя из аккаунта */}
          <Route path="/forgot-password" element={<AuthPage view="forgot" />} />
          <Route path="/reset-password" element={<AuthPage view="reset" />} />
          <Route path="/verify-email" element={<AuthPage view="verify" />} />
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
  return "/";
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
