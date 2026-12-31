import { Link, NavLink } from "react-router";
import type { User } from "../api/types";
import { NotificationBell } from "../features/notifications/NotificationBell";
import { profilePath } from "../features/profile/paths";
import { SearchBox } from "../features/search/SearchBox";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";
import { sections } from "./sections";

type Props = { user: User; onEpisodeMarked: () => void };

export function AppHeader({ user, onEpisodeMarked }: Props) {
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
        {/* На телефоне и планшете разделы внизу, см. BottomNav */}
        <nav aria-label="Разделы сайта" className="hidden gap-6 self-stretch lg:flex">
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
        <div className="min-w-0 flex-1 lg:ml-auto lg:max-w-90">
          <SearchBox />
        </div>
        <NotificationBell timeZone={user.timezone} onEpisodeMarked={onEpisodeMarked} />
        {/* «Выйти» — в меню «⋯» своего профиля */}
        <NavLink
          to={profilePath(user)}
          aria-label={`Мой профиль: ${user.display_name}`}
          className="focus-visible:outline-accent aria-[current=page]:ring-accent shrink-0 rounded-full ring-white/15 hover:ring-2 focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:ring-2"
        >
          <Avatar user={user} size="menu" />
        </NavLink>
      </div>
    </header>
  );
}
