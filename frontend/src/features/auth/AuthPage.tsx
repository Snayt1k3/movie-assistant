import { Link, useLocation } from "react-router";
import { Logo } from "../../components/Logo";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { useSession } from "./session";

type Props = { view: "login" | "register" };

export function AuthPage({ view }: Props) {
  // После входа reload() загружает пользователя, и App сам переключается на библиотеку.
  const { reload } = useSession();

  return (
    <div className="mx-auto flex min-h-dvh max-w-295 flex-col px-5 sm:px-14">
      <header className="flex h-21 shrink-0 items-center">
        <Logo />
      </header>

      <main className="grid flex-1 items-start gap-16 pt-4 pb-12 lg:grid-cols-[1fr_420px] lg:items-center lg:pt-0 lg:pb-21">
        <Intro />

        <section className="rounded-card bg-surface mx-auto w-full max-w-105 p-6 ring-1 ring-white/6 ring-inset sm:p-8">
          <h1 className="text-text mb-6 font-serif text-4xl">
            {view === "login" ? "Вход" : "Регистрация"}
          </h1>

          {view === "login" ? (
            <>
              <LoginForm onSuccess={reload} />
              <Switch question="Нет аккаунта?" action="Зарегистрироваться" to="/register" />
            </>
          ) : (
            <>
              <RegisterForm onSuccess={reload} />
              <Switch question="Уже есть аккаунт?" action="Войти" to="/login" />
            </>
          )}
        </section>
      </main>
    </div>
  );
}

type SwitchProps = { question: string; action: string; to: string };

function Switch({ question, action, to }: SwitchProps) {
  const location = useLocation(); // state помнит, куда вернуться после входа

  return (
    <p className="mt-6 text-center text-sm">
      {question}{" "}
      <Link
        to={to}
        state={location.state}
        className="text-accent hover:text-accent-hover focus-visible:outline-accent rounded-sm py-1 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {action}
      </Link>
    </p>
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
