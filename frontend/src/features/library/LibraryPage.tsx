import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { getLibraryCounts } from "../../api/library";
import type { LibraryCounts } from "../../api/library";
import type { User } from "../../api/types";
import { AppHeader } from "../../components/AppHeader";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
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
  const [notice, setNotice] = useState<NoticeValue | null>(null);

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

  return (
    <div className="mx-auto max-w-295 px-5 sm:px-14">
      <AppHeader user={user} />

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

      <Notice notice={notice} onHide={() => setNotice(null)} />
    </div>
  );
}
