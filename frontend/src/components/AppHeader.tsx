import { Link, NavLink } from "react-router";
import type { User } from "../api/types";
import { SearchBox } from "../features/search/SearchBox";
import { AccountMenu } from "./AccountMenu";
import { Logo } from "./Logo";
import { sections } from "./sections";

type Props = { user: User };

export function AppHeader({ user }: Props) {
  return (
    <header className="bg-bg/85 sticky top-0 z-20 border-b border-white/8 backdrop-blur-lg">
      <div className="mx-auto flex h-17 max-w-295 items-center gap-3 px-5 sm:gap-6 sm:px-14">
        <Link
          to="/"
          aria-label="Сеанс, на главную"
          className="focus-visible:outline-accent rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <Logo compact />
        </Link>
        {/* На телефоне разделы внизу, см. BottomNav */}
        <nav aria-label="Разделы сайта" className="hidden gap-6 self-stretch md:flex">
          {sections.map(({ to, label }) => (
            // NavLink сам ставит aria-current="page" открытому разделу.
            // Черта под ним ложится на нижнюю границу шапки
            <NavLink
              key={to}
              to={to}
              className="hover:text-text aria-[current=page]:text-text aria-[current=page]:border-accent focus-visible:outline-accent -mb-px flex items-center border-b-2 border-transparent pt-0.5 text-[15px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-4"
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0 flex-1 md:ml-auto md:max-w-90">
          <SearchBox />
        </div>
        <AccountMenu user={user} />
      </div>
    </header>
  );
}
