import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { getFeed } from "../../api/feed";
import type { FeedItem } from "../../api/types";
import { Button } from "../../components/Button";
import { clockTime, dayHeading, timeAgo, todayIn } from "../../dates";
import { FeedCard } from "./FeedCard";
import { groupByDay } from "./groups";
import type { Block } from "./groups";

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
type Props = { query: string; empty: ReactNode; timeZone: string };

export function FeedList({ query, empty, timeZone }: Props) {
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
      const today = todayIn(timeZone);
      return (
        // Приглушаем с задержкой: быстрый ответ успеет прийти раньше, и ничего не мигнёт
        <div
          aria-busy={stale}
          className={stale ? "opacity-50 transition-opacity delay-150 duration-200" : undefined}
        >
          <div className="space-y-14">
            {groupByDay(items, timeZone).map(({ day, blocks }) => (
              <section key={day} aria-labelledby={`feed-${day}`}>
                <h2
                  id={`feed-${day}`}
                  className="text-text border-line mb-7 border-b pb-3 font-serif text-[26px] leading-tight"
                >
                  {dayHeading(day, today)}
                </h2>
                <ul className="space-y-10">
                  {blocks.map((block) => {
                    const { id, created_at } = latest(block);
                    // день уже в заголовке, поэтому у прошлых дней — часы
                    const time =
                      day === today ? timeAgo(created_at) : clockTime(created_at, timeZone);
                    return (
                      <li key={id}>
                        <FeedCard block={block} time={time} />
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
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

function latest(block: Block) {
  return block.kind === "review" ? block.item : block.items[0];
}

function Skeleton() {
  return (
    <div role="status">
      <span className="sr-only">Загрузка ленты</span>
      <div aria-hidden="true" className="space-y-10 motion-safe:animate-pulse">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i}>
            <div className="flex items-center gap-4">
              <div className="bg-surface size-11 rounded-full" />
              <div className="bg-surface h-4 w-48 rounded" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-4 sm:pl-15">
              {Array.from({ length: 3 }, (_, j) => (
                <div key={j} className="bg-surface rounded-control aspect-2/3" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
