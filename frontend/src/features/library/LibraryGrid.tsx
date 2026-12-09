import { useEffect, useRef, useState } from "react";
import { getLibrary, markNextEpisode } from "../../api/library";
import type { LibraryItem } from "../../api/types";
import { Button } from "../../components/Button";
import { focusSearch } from "../search/focusSearch";
import { TitleCard } from "../title/TitleCard";
import { EntryDialog } from "./EntryDialog";
import { nextEpisodeNotice } from "./nextEpisode";
import { emptyTexts, inTab, tabFilter } from "./tabs";
import type { Tab } from "./tabs";

type Ready = {
  kind: "ready";
  items: LibraryItem[];
  hasMore: boolean;
  more: "idle" | "loading" | "error"; // догрузка следующей страницы
};

type State = { kind: "loading" } | { kind: "error" } | Ready;

// Как в макете профиля: 3 колонки на телефоне, 6 на десктопе
const gridClass =
  "grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-5 sm:gap-y-8 md:grid-cols-4 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-9";

type Props = {
  userRef: string;
  tab: Tab;
  onChanged: () => void; // библиотека изменилась: пора обновить счётчики
  notify: (text: string) => void;
};

// Рендерить с key={tab}: у каждой вкладки своё состояние, ответы разных вкладок не смешиваются.
export function LibraryGrid({ userRef, tab, onChanged, notify }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<LibraryItem | null>(null);
  const marking = useRef(new Set<number>()); // тайтлы, по которым «+1» ещё выполняется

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

  // Список мог измениться, пока шёл запрос, поэтому дальше только setState(prev => …).
  function updateReady(change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" ? change(prev) : prev));
  }

  async function loadMore() {
    if (state.kind !== "ready") return;
    updateReady((ready) => ({ ...ready, more: "loading" }));

    const r = await getLibrary(userRef, tabFilter(tab), state.items.length);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady((ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady((ready) => {
      // Если библиотека изменилась между запросами, страницы могут пересечься
      const known = new Set(ready.items.map((item) => item.title.id));
      const fresh = r.data.items.filter((item) => !known.has(item.title.id));
      return {
        ...ready,
        items: [...ready.items, ...fresh],
        hasMore: r.data.has_more,
        more: "idle",
      };
    });
  }

  // Карточка остаётся на месте, уходит из вкладки или возвращается в её начало.
  function applyItem(item: LibraryItem) {
    updateReady((ready) => {
      const present = ready.items.some((x) => x.title.id === item.title.id);
      if (!inTab(item, tab)) {
        return { ...ready, items: ready.items.filter((x) => x.title.id !== item.title.id) };
      }
      return {
        ...ready,
        items: present
          ? ready.items.map((x) => (x.title.id === item.title.id ? item : x))
          : [item, ...ready.items],
      };
    });
    onChanged();
  }

  function removeItem(titleId: number) {
    updateReady((ready) => ({
      ...ready,
      items: ready.items.filter((x) => x.title.id !== titleId),
    }));
    setEditing(null);
    onChanged();
  }

  async function handleNextEpisode(item: LibraryItem) {
    const { id } = item.title;
    if (marking.current.has(id)) return;
    marking.current.add(id);
    const r = await markNextEpisode(id);
    marking.current.delete(id);

    if (r.kind === "ok") applyItem(r.item);
    if (r.kind === "error") console.error(r.message);
    notify(nextEpisodeNotice(item, r));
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
      return (
        <>
          {editing !== null && (
            <EntryDialog
              item={editing}
              onChange={(item) => {
                setEditing(item);
                applyItem(item);
              }}
              onRemoved={() => removeItem(editing.title.id)}
              onClose={() => setEditing(null)}
            />
          )}
          {state.items.length === 0 && !state.hasMore && (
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
          )}
          <ul className={gridClass}>
            {state.items.map((item) => (
              <li key={item.title.id}>
                <TitleCard
                  item={item}
                  showStatus={tab === "all" || tab === "favorite"}
                  onNextEpisode={() => void handleNextEpisode(item)}
                  onEdit={() => setEditing(item)}
                />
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
