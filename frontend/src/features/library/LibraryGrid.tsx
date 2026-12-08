import { useEffect, useState } from "react";
import { getLibrary } from "../../api/library";
import type { LibraryItem } from "../../api/types";
import { Button } from "../../components/Button";
import { TitleCard } from "./TitleCard";
import { emptyTexts, tabFilter } from "./tabs";
import type { Tab } from "./tabs";

type State =
  | { kind: "loading" }
  | { kind: "error" }
  | {
      kind: "ready";
      items: LibraryItem[];
      hasMore: boolean;
      more: "idle" | "loading" | "error"; // догрузка следующей страницы
    };

const gridClass =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-6";

type Props = { userRef: string; tab: Tab };

// Рендерить с key={tab}: у каждой вкладки своё состояние, ответы разных вкладок не смешиваются.
export function LibraryGrid({ userRef, tab }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getLibrary(userRef, tabFilter(tab), 0).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setState({ kind: "error" });
        return;
      }
      setState({ kind: "ready", items: r.data.items, hasMore: r.data.has_more, more: "idle" });
    });
    return () => {
      cancelled = true;
    };
  }, [userRef, tab, attempt]);

  function retry() {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  }

  async function loadMore() {
    if (state.kind !== "ready") return;
    setState({ ...state, more: "loading" });

    const r = await getLibrary(userRef, tabFilter(tab), state.items.length);
    if (r.kind === "error") {
      console.error(r.message);
      setState({ ...state, more: "error" });
      return;
    }
    // Если библиотека изменилась между запросами, страницы могут пересечься
    const known = new Set(state.items.map((item) => item.title.id));
    const fresh = r.data.items.filter((item) => !known.has(item.title.id));
    setState({
      kind: "ready",
      items: [...state.items, ...fresh],
      hasMore: r.data.has_more,
      more: "idle",
    });
  }

  switch (state.kind) {
    case "loading":
      return <Skeleton />;
    case "error":
      return (
        <div role="alert" className="max-w-80">
          <p className="mb-5">Не удалось загрузить библиотеку.</p>
          <Button type="button" onClick={retry}>
            Повторить
          </Button>
        </div>
      );
    case "ready":
      if (state.items.length === 0) return <p>{emptyTexts[tab]}</p>;
      return (
        <>
          <ul className={gridClass}>
            {state.items.map((item) => (
              <li key={item.title.id}>
                <TitleCard item={item} showStatus={tab === "all" || tab === "favorite"} />
              </li>
            ))}
          </ul>
          {state.hasMore && (
            <div className="mx-auto mt-10 max-w-80 text-center">
              {state.more === "error" && (
                <p role="alert" className="text-danger mb-3 text-sm">
                  Не удалось загрузить продолжение.
                </p>
              )}
              <Button type="button" onClick={loadMore} disabled={state.more === "loading"}>
                {state.more === "loading" ? "Загружаем…" : "Показать ещё"}
              </Button>
            </div>
          )}
        </>
      );
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

function Skeleton() {
  return (
    <div role="status">
      <span className="sr-only">Загрузка библиотеки</span>
      <div className={gridClass} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="motion-safe:animate-pulse">
            <div className="rounded-control bg-surface aspect-2/3" />
            <div className="bg-surface mt-3 h-4 w-3/4 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
