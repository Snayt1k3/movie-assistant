import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { getFeed } from "../../api/feed";
import type { FeedItem } from "../../api/types";
import { Button } from "../../components/Button";
import { FeedCard } from "./FeedCard";

type Ready = {
  kind: "ready";
  query: string; // чей это список: пока грузится другой, на экране остаётся прежний
  load: number; // номер загрузки: догрузка не должна дописать страницу к уже другому списку
  items: FeedItem[];
  cursor: string | null; // null — дальше ничего нет
  more: "idle" | "loading" | "error"; // догрузка следующей страницы
};
type State = { kind: "loading" } | { kind: "error"; query: string } | Ready;

// query — фильтры, см. feedQuery
type Props = { query: string; empty: ReactNode };

export function FeedList({ query, empty }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const loads = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const load = ++loads.current;
    getFeed(query, null).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setState({ kind: "error", query });
        return;
      }
      const { items, next_cursor: cursor } = r.data;
      setState({ kind: "ready", query, load, items, cursor, more: "idle" });
    });
    return () => {
      cancelled = true;
    };
  }, [query, attempt]);

  // Список мог измениться, пока шёл запрос, поэтому дальше только setState(prev => …)
  function updateReady(load: number, change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" && prev.load === load ? change(prev) : prev));
  }

  async function loadMore({ query, load, cursor }: Ready) {
    updateReady(load, (ready) => ({ ...ready, more: "loading" }));
    const r = await getFeed(query, cursor);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady(load, (ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady(load, (ready) => {
      const known = new Set(ready.items.map((item) => item.id));
      const fresh = r.data.items.filter((item) => !known.has(item.id));
      return {
        ...ready,
        items: [...ready.items, ...fresh],
        cursor: r.data.next_cursor,
        more: "idle",
      };
    });
  }

  switch (state.kind) {
    case "loading":
      return <Skeleton />;
    case "error":
      if (state.query !== query) return <Skeleton />; // ошибка была у прежних фильтров
      return (
        <div role="alert" className="max-w-80">
          <p className="mb-5">Не удалось загрузить ленту.</p>
          <Button
            type="button"
            onClick={() => {
              setState({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
          >
            Повторить
          </Button>
        </div>
      );
    case "ready": {
      const { items, cursor, more } = state;
      const stale = state.query !== query; // на экране ещё прежний список
      if (items.length === 0 && cursor === null) return stale ? <Skeleton /> : empty;
      return (
        // Приглушаем с задержкой: быстрый ответ успеет прийти раньше, и ничего не мигнёт
        <div
          aria-busy={stale}
          className={stale ? "opacity-50 transition-opacity delay-150 duration-200" : undefined}
        >
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.id}>
                <FeedCard item={item} />
              </li>
            ))}
          </ul>
          {cursor !== null && (
            <div className="mx-auto mt-10 max-w-80 text-center">
              {more === "error" && (
                <p role="alert" className="text-danger mb-3 text-sm">
                  Не удалось загрузить продолжение.
                </p>
              )}
              <Button
                type="button"
                onClick={() => void loadMore(state)}
                disabled={stale || more === "loading"}
              >
                {more === "loading" ? "Загружаем…" : "Показать ещё"}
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
    <div role="status" className="space-y-4">
      <span className="sr-only">Загрузка ленты</span>
      {Array.from({ length: 4 }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="bg-surface rounded-card h-44 motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}
