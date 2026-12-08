import { useState } from "react";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

// Роутера пока нет — экран переключается состоянием.
type View = "login" | "register" | "done";

const titles: Record<View, string> = {
  login: "Вход",
  register: "Регистрация",
  done: "Вы вошли",
};

export function AuthPage() {
  const [view, setView] = useState<View>("login");

  return (
    <div className="mx-auto flex min-h-dvh max-w-295 flex-col px-5 sm:px-14">
      <header className="flex h-21 shrink-0 items-center">
        <Logo />
      </header>

      <main className="grid flex-1 items-start gap-16 pt-4 pb-12 lg:grid-cols-[1fr_420px] lg:items-center lg:pt-0 lg:pb-21">
        <Intro />

        <section className="rounded-card bg-surface mx-auto w-full max-w-105 p-6 ring-1 ring-white/6 ring-inset sm:p-8">
          <h1 className="text-text mb-6 font-serif text-4xl">{titles[view]}</h1>

          {view === "login" && (
            <>
              <LoginForm onSuccess={() => setView("done")} />
              <Switch
                question="Нет аккаунта?"
                action="Зарегистрироваться"
                onClick={() => setView("register")}
              />
            </>
          )}

          {view === "register" && (
            <>
              <RegisterForm onSuccess={() => setView("done")} />
              <Switch
                question="Уже есть аккаунт?"
                action="Войти"
                onClick={() => setView("login")}
              />
            </>
          )}

          {/* TODO: заменить переходом в библиотеку, когда появятся сессия и роутер */}
          {view === "done" && <p role="status">Библиотека скоро появится здесь.</p>}
        </section>
      </main>
    </div>
  );
}

type SwitchProps = { question: string; action: string; onClick: () => void };

function Switch({ question, action, onClick }: SwitchProps) {
  return (
    <p className="mt-6 text-center text-sm">
      {question}{" "}
      <button
        type="button"
        onClick={onClick}
        className="text-accent hover:text-accent-hover focus-visible:outline-accent cursor-pointer rounded-sm py-1 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {action}
      </button>
    </p>
  );
}

function Logo() {
  return (
    <div className="text-text flex items-center gap-2.5 font-serif text-[25px]">
      <svg
        className="text-accent size-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <path d="M3 9h18M3 15h18M8 4v16M16 4v16" />
      </svg>
      Сеанс
    </div>
  );
}

const episodes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const watched = 4;

// Левая колонка: на узких экранах скрыта, там нужна только форма.
function Intro() {
  return (
    <div className="hidden lg:block">
      <p className="text-text max-w-140 font-serif text-6xl leading-[1.05] tracking-tight text-balance">
        Кинодневник, который помнит, на какой вы серии
      </p>
      <div className="mt-10 flex gap-2" aria-hidden="true">
        {episodes.map((n) => (
          <span
            key={n}
            className={
              n <= watched
                ? "bg-accent text-on-accent grid size-9 place-items-center rounded-[11px] text-sm font-semibold"
                : "bg-raised text-faint grid size-9 place-items-center rounded-[11px] text-sm font-semibold"
            }
          >
            {n}
          </span>
        ))}
      </div>
    </div>
  );
}
