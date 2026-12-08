import { logout } from "../api/auth";
import type { User } from "../api/types";

type Props = { user: User };

// Нативный popover: браузер сам закрывает его по Esc и клику снаружи
export function AccountMenu({ user }: Props) {
  return (
    <>
      <button
        type="button"
        popoverTarget="account-menu"
        aria-label={`Аккаунт: ${user.display_name}`}
        className="bg-raised text-text focus-visible:outline-accent flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full font-bold ring-1 ring-white/15 ring-inset hover:ring-white/34 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {/* Array.from, а не [0]: эмодзи в начале имени не разрежется пополам */}
        {Array.from(user.display_name)[0]?.toLocaleUpperCase("ru")}
      </button>
      {/* popover рисуется поверх страницы и не знает про кнопку. Отступ справа повторяет
          поля общей колонки: 534px = половина её ширины (590) минус поле (56) */}
      <div
        id="account-menu"
        popover="auto"
        className="rounded-control bg-raised text-muted fixed inset-auto top-19 right-5 w-60 p-2 shadow-2xl ring-1 shadow-black ring-white/15 sm:right-[max(56px,calc(50%-534px))]"
      >
        <div className="px-3 pt-2 pb-3">
          <p className="text-text truncate font-semibold">{user.display_name}</p>
          {user.email !== null && <p className="truncate text-sm">{user.email}</p>}
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="text-text focus-visible:outline-accent h-11 w-full cursor-pointer rounded-lg px-3 text-left text-[15px] font-semibold hover:bg-white/7 focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          Выйти
        </button>
      </div>
    </>
  );
}
