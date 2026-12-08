import { logout } from "../../api/auth";
import type { User } from "../../api/types";
import { Logo } from "../../components/Logo";
import { LibraryList } from "./LibraryList";

type Props = { user: User };

export function LibraryPage({ user }: Props) {
  return (
    <div className="mx-auto max-w-295 px-5 sm:px-14">
      <header className="flex h-21 items-center gap-5">
        <Logo />
        <span className="ml-auto min-w-0 truncate text-sm">{user.display_name}</span>
        <button
          type="button"
          onClick={() => void logout()}
          className="rounded-control text-text focus-visible:outline-accent h-11 shrink-0 cursor-pointer px-4 text-sm font-bold ring-1 ring-white/15 transition-shadow ring-inset hover:ring-white/34 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Выйти
        </button>
      </header>

      <main className="pt-6 pb-16">
        <h1 className="text-text mb-6 font-serif text-4xl">Библиотека</h1>
        <LibraryList userRef={String(user.id)} />
      </main>
    </div>
  );
}
