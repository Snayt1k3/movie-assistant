import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { getLibraryCounts } from "../../api/library";
import type { LibraryCounts } from "../../api/library";
import type { User } from "../../api/types";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
import { LibraryGrid } from "./LibraryGrid";
import { LibraryTabs } from "./LibraryTabs";
import { focusSearch } from "../search/focusSearch";
import { useLibrarySort, withSort } from "./sort";
import { emptyTexts, parseTab, tabs } from "./tabs";

type Props = { user: User };

export function LibraryPage({ user }: Props) {
  const userRef = String(user.id);
  const [searchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("tab"));
  const [sort, setSort] = useLibrarySort();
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
    <>
      {/* min-h-dvh: короткий список не должен укорачивать страницу и сбивать прокрутку */}
      <main className="min-h-dvh pt-6 pb-16">
        <h1 className="text-text mb-6 font-serif text-4xl">Библиотека</h1>
        <LibraryTabs
          items={tabs}
          current={tab}
          counts={counts}
          to={(t) => withSort("/library", { tab: t }, sort)}
        />
        <div className="mt-8">
          <LibraryGrid
            userRef={userRef}
            tab={tab}
            sort={sort}
            onSort={setSort}
            editable
            empty={
              <p>
                {emptyTexts[tab]}{" "}
                <button
                  type="button"
                  onClick={focusSearch}
                  className="text-accent hover:text-accent-hover focus-visible:outline-accent cursor-pointer rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Найти фильм или сериал
                </button>
              </p>
            }
            onChanged={() => setVersion((n) => n + 1)}
            notify={(text) => setNotice({ text })}
          />
        </div>
      </main>

      <Notice notice={notice} onHide={() => setNotice(null)} />
    </>
  );
}
