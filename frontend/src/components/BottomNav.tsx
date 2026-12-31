import { NavLink } from "react-router";
import { sections } from "./sections";

// Разделы на телефоне и планшете. На широком экране они в шапке
export function BottomNav() {
  return (
    <nav
      aria-label="Разделы сайта"
      className="bg-surface fixed inset-x-0 bottom-0 z-20 flex h-16 border-t border-white/8 lg:hidden"
    >
      {sections.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          className="aria-[current=page]:text-accent focus-visible:outline-accent flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-6"
            aria-hidden="true"
          >
            {icon}
          </svg>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
