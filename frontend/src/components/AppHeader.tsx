import { Link } from "react-router";
import { logout } from "../api/auth";
import type { User } from "../api/types";
import { SearchBox } from "../features/search/SearchBox";
import { Logo } from "./Logo";

type Props = { user: User };

export function AppHeader({ user }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-4 py-5 sm:flex-nowrap">
      <Link
        to="/library"
        aria-label="Сеанс, к библиотеке"
        className="focus-visible:outline-accent rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <Logo />
      </Link>
      {/* На телефоне поиск уходит на вторую строку */}
      <div className="order-last w-full sm:order-none sm:ml-4 sm:w-auto sm:max-w-100 sm:flex-1">
        <SearchBox />
      </div>
      <span className="ml-auto hidden min-w-0 truncate text-sm md:block">{user.display_name}</span>
      <button
        type="button"
        onClick={() => void logout()}
        className="rounded-control text-text focus-visible:outline-accent ml-auto h-11 shrink-0 cursor-pointer px-4 text-sm font-bold ring-1 ring-white/15 transition-shadow ring-inset hover:ring-white/34 focus-visible:outline-2 focus-visible:outline-offset-2 md:ml-0"
      >
        Выйти
      </button>
    </header>
  );
}
