import { Navigate, Route, Routes } from "react-router";
import { Button } from "./components/Button";
import { AuthPage } from "./features/auth/AuthPage";
import { useSession } from "./features/auth/session";
import { LibraryPage } from "./features/library/LibraryPage";

export default function App() {
  const { session, reload } = useSession();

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
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      );
    case "authed":
      return (
        <Routes>
          <Route path="/library" element={<LibraryPage user={session.user} />} />
          <Route path="*" element={<Navigate to="/library" replace />} />
        </Routes>
      );
    default: {
      const _exhaustive: never = session;
      return _exhaustive;
    }
  }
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
