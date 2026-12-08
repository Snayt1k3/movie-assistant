import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { logout } from "../../api/auth";
import { getLibraryCounts } from "../../api/library";
import type { LibraryCounts } from "../../api/library";
import type { User } from "../../api/types";
import { Logo } from "../../components/Logo";
import { LibraryGrid } from "./LibraryGrid";
import { LibraryTabs } from "./LibraryTabs";
import { parseTab } from "./tabs";

type Props = { user: User };

export function LibraryPage({ user }: Props) {
  const userRef = String(user.id);
  const [searchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("tab"));
  const [counts, setCounts] = useState<LibraryCounts | null>(null);
  const [version, setVersion] = useState(0); // растёт с каждым изменением библиотеки
  const [notice, setNotice] = useState<{ text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getLibraryCounts(userRef).then((r) => {
      if (cancelled) return;
      if (r.kind === "ok") setCounts(r.data);
      else console.error(r.message); // без счётчиков страница остаётся рабочей
    });
    return () => {
      cancelled = true;
    };
  }, [userRef, version]);

  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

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
        <LibraryTabs current={tab} counts={counts} />
        <div className="mt-8">
          <LibraryGrid
            key={tab}
            userRef={userRef}
            tab={tab}
            onChanged={() => setVersion((n) => n + 1)}
            notify={(text) => setNotice({ text })}
          />
        </div>
      </main>

      {/* Контейнер есть всегда: скринридер читает только изменения внутри уже существующего */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-5 bottom-5 flex justify-center"
      >
        {notice !== null && (
          <p className="rounded-control bg-raised text-text px-5 py-3 text-sm ring-1 ring-white/15 ring-inset">
            {notice.text}
          </p>
        )}
      </div>
    </div>
  );
}
