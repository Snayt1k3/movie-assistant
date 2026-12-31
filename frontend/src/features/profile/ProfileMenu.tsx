import { logout } from "../../api/auth";
import type { User } from "../../api/types";
import { Button } from "../../components/Button";

type Props = {
  user: User;
  onShare: () => void;
  onChangePassword: () => void;
  onDelete: () => void;
};

const menuId = "profile-menu";

const itemClass =
  "focus-visible:outline-accent flex h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-[15px] font-semibold hover:bg-white/7 focus-visible:outline-2 focus-visible:-outline-offset-2";

// Меню «⋯» своего профиля. Нативный popover: браузер сам закрывает его по Esc и клику снаружи
export function ProfileMenu({ user, onShare, onChangePassword, onDelete }: Props) {
  return (
    <>
      <span className="[anchor-name:--profile-menu]">
        <Button
          type="button"
          variant="ghost"
          square
          popoverTarget={menuId}
          aria-label="Меню профиля"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </Button>
      </span>
      {/* Встаёт под кнопкой правым краем к ней. Браузер без position-area покажет меню по центру */}
      <div
        id={menuId}
        popover="auto"
        className="rounded-control bg-raised text-muted m-auto w-60 p-2 text-left shadow-2xl ring-1 shadow-black ring-white/15 supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:m-0 supports-[position-area:bottom]:mt-2 supports-[position-area:bottom]:[position-anchor:--profile-menu] supports-[position-area:bottom]:[position-area:bottom_span-left]"
      >
        <p className="truncate px-3 pt-2 pb-2.5 text-sm">{user.email}</p>
        <button
          type="button"
          popoverTarget={menuId}
          popoverTargetAction="hide"
          onClick={onShare}
          className={`${itemClass} text-text`}
        >
          Поделиться профилем
        </button>
        <button
          type="button"
          popoverTarget={menuId}
          popoverTargetAction="hide"
          onClick={onChangePassword}
          className={`${itemClass} text-text`}
        >
          Сменить пароль
        </button>
        <button type="button" onClick={() => void logout()} className={`${itemClass} text-text`}>
          Выйти
        </button>
        <button
          type="button"
          popoverTarget={menuId}
          popoverTargetAction="hide"
          onClick={onDelete}
          className={`${itemClass} text-danger`}
        >
          Удалить аккаунт
        </button>
      </div>
    </>
  );
}
