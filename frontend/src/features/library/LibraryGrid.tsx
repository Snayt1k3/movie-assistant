import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { getLibrary, markNextEpisode } from "../../api/library";
import type { LibraryItem, LibrarySort } from "../../api/types";
import { Button } from "../../components/Button";
import { Select } from "../../components/Select";
import { TitleCard } from "../title/TitleCard";
import { EntryDialog } from "./EntryDialog";
import { nextEpisodeNotice } from "./nextEpisode";
import { parseSort, sorts } from "./sort";
import { inTab, tabFilter } from "./tabs";
import type { Tab } from "./tabs";

type Ready = {
  kind: "ready";
  tab: Tab; // чей это список: пока грузится другая вкладка, на экране остаётся прежняя
  sort: LibrarySort;
  load: number; // номер загрузки: догрузка не должна дописать страницу к уже другому списку
  items: LibraryItem[];
  hasMore: boolean;
  more: "idle" | "loading" | "error"; // догрузка следующей страницы
};

type State = { kind: "loading" } | { kind: "error"; tab: Tab; sort: LibrarySort } | Ready;

// Как в макете профиля: 3 колонки на телефоне, 6 на десктопе
const gridClass =
  "grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-5 sm:gap-y-8 md:grid-cols-4 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-9";

type Props = {
  userRef: string;
  tab: Tab;
  sort: LibrarySort;
  onSort: (sort: LibrarySort) => void;
  version?: number; // выросла — библиотеку поменяли вне сетки, перечитать список
  editable: boolean; // своя библиотека: +1 серия и правка записи
  empty: ReactNode; // что показать, если во вкладке ничего нет
  onChanged: () => void; // библиотека изменилась: пора обновить счётчики
  notify: (text: string) => void;
};

// Рендерить без key={tab}: пересоздание сетки меняет высоту страницы, и она дёргается.
export function LibraryGrid({
  userRef,
  tab,
  sort,
  onSort,
  version = 0,
  editable,
  empty,
  onChanged,
  notify,
}: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<LibraryItem | null>(null);
  const [editingTab, setEditingTab] = useState(tab);
  const loads = useRef(0);
  const marking = useRef(new Set<number>()); // тайтлы, по которым «+1» ещё выполняется

  // Вкладку сменили кнопкой «назад» при открытом окне — окно закрываем
  if (editingTab !== tab) {
    setEditingTab(tab);
    setEditing(null);
  }

  useEffect(() => {
    let cancelled = false;
    const load = ++loads.current;
    getLibrary(userRef, tabFilter(tab), sort, 0).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setState({ kind: "error", tab, sort });
        return;
      }
      setState({
        kind: "ready",
        tab,
        sort,
        load,
        items: r.data.items,
        hasMore: r.data.has_more,
        more: "idle",
      });
    });
    return () => {
      cancelled = true;
    };
  }, [userRef, tab, sort, version, attempt]);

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
    const { load } = state;
    updateReady((ready) => ({ ...ready, more: "loading" }));

    const r = await getLibrary(userRef, tabFilter(state.tab), state.sort, state.items.length);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady((ready) => (ready.load === load ? { ...ready, more: "error" } : ready));
      return;
    }
    updateReady((ready) => {
      if (ready.load !== load) return ready; // список уже другой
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
      if (!inTab(item, ready.tab)) {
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
      if (state.tab !== tab || state.sort !== sort) return <Skeleton />; // ошибка была у другого списка
      return (
        <div role="alert" className="max-w-80">
          <p className="mb-5">Не удалось загрузить библиотеку.</p>
          <Button type="button" onClick={retry}>
            Повторить
          </Button>
        </div>
      );
    case "ready": {
      const stale = state.tab !== tab || state.sort !== sort; // на экране ещё прежний список
      return (
        // Приглушаем с задержкой: быстрый ответ успеет прийти раньше, и ничего не мигнёт
        <div
          aria-busy={stale}
          className={stale ? "opacity-50 transition-opacity delay-150 duration-200" : undefined}
        >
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
          {state.items.length === 0 && !state.hasMore && !stale && empty}
          {/* Один тайтл сортировать не с чем */}
          {(state.items.length > 1 || stale) && (
            <div className="mb-6 w-44">
              <Select label="Сортировка" value={sort} onChange={(v) => onSort(parseSort(v))}>
                {sorts.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <ul className={gridClass}>
            {state.items.map((item) => (
              <li key={item.title.id}>
                <TitleCard
                  item={item}
                  showStatus={state.tab === "all" || state.tab === "favorite"}
                  onNextEpisode={editable ? () => void handleNextEpisode(item) : undefined}
                  onEdit={editable ? () => setEditing(item) : undefined}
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
              <Button type="button" onClick={loadMore} disabled={stale || state.more === "loading"}>
                {state.more === "loading" ? "Загружаем…" : "Показать ещё"}
              </Button>
            </div>
          )}
        </div>
      );
    }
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
