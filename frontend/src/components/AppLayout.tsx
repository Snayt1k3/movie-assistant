import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router";
import type { User } from "../api/types";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

type Props = { user: User };

// Общий каркас страниц после входа: шапка и меню остаются на месте, меняется только Outlet
export function AppLayout({ user }: Props) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  // Растёт, когда серию отметили из уведомления: страница перечитывает данные
  const [version, setVersion] = useState(0);

  // Роутер не прокручивает страницу сам: из середины библиотеки попали бы в середину тайтла.
  // POP — «назад» и «вперёд», там место прокрутки возвращает браузер.
  // Сравниваем путь сами: navigationType меняется и без смены страницы — первый клик по фильтру
  // после загрузки (POP → PUSH) выбрасывал бы наверх.
  const shownPath = useRef<string | null>(null);
  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return (
    <>
      <AppHeader user={user} onEpisodeMarked={() => setVersion((n) => n + 1)} />
      {/* Нижний отступ на телефоне — под BottomNav */}
      <div className="mx-auto max-w-295 px-5 pb-16 sm:px-14 md:pb-0">
        <Outlet key={version} />
      </div>
      <BottomNav />
    </>
  );
}
