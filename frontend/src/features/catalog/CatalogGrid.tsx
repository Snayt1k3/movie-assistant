import { useEffect, useRef, useState } from "react";
import { getCatalog } from "../../api/titles";
import type { CatalogItem } from "../../api/types";
import { Button } from "../../components/Button";
import { PosterCard } from "../title/PosterCard";
import { categoryLabels } from "../title/labels";

type Ready = {
  kind: "ready";
  query: string; // чей это список: пока грузится другой, на экране остаётся прежний
  load: number; // номер загрузки: догрузка не должна дописать страницу к уже другому списку
  items: CatalogItem[];
  offset: number; // откуда брать следующую страницу
  hasMore: boolean;
  more: "idle" | "loading" | "error"; // догрузка следующей страницы
};

type State = { kind: "loading" } | { kind: "error"; query: string } | Ready;

const gridClass =
  "grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-5 sm:gap-y-8 md:grid-cols-4 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-9";

// query — фильтры, см. catalogQuery
export function CatalogGrid({ query }: { query: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const loads = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const load = ++loads.current;
    getCatalog(query, 0).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setState({ kind: "error", query });
        return;
      }
      const { items, has_more: hasMore } = r.data;
      setState({ kind: "ready", query, load, items, offset: items.length, hasMore, more: "idle" });
    });
    return () => {
      cancelled = true;
    };
  }, [query, attempt]);

  // Список мог измениться, пока шёл запрос, поэтому дальше только setState(prev => …)
  function updateReady(load: number, change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" && prev.load === load ? change(prev) : prev));
  }

  async function loadMore({ query, load, offset }: Ready) {
    updateReady(load, (ready) => ({ ...ready, more: "loading" }));
    const r = await getCatalog(query, offset);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady(load, (ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady(load, (ready) => {
      // Каталог пополняется между запросами, и страницы могут пересечься
      const known = new Set(ready.items.map((item) => item.title.id));
      const fresh = r.data.items.filter((item) => !known.has(item.title.id));
      return {
        ...ready,
        items: [...ready.items, ...fresh],
        offset: offset + r.data.items.length,
        hasMore: r.data.has_more,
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
          <p className="mb-5">Не удалось загрузить каталог.</p>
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
      const stale = state.query !== query; // на экране ещё прежний список
      return (
        // Приглушаем с задержкой: быстрый ответ успеет прийти раньше, и ничего не мигнёт
        <div
          aria-busy={stale}
          className={stale ? "opacity-50 transition-opacity delay-150 duration-200" : undefined}
        >
          <p role="status" className={state.items.length === 0 ? undefined : "sr-only"}>
            {state.items.length === 0
              ? "Ничего не нашлось. Попробуйте убрать часть фильтров."
              : `Показано: ${state.items.length}`}
          </p>
          <ul className={gridClass}>
            {state.items.map(({ title, entry, ext_rating: rating }) => (
              <li key={title.id} className="min-w-0">
                <PosterCard
                  title={title}
                  status={entry?.status ?? null}
                  badge={rating !== null ? <Rating value={rating} /> : undefined}
                  meta={
                    title.year !== null
                      ? `${categoryLabels[title.category]} · ${title.year}`
                      : categoryLabels[title.category]
                  }
                  heading="h2"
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
              <Button
                type="button"
                onClick={() => void loadMore(state)}
                disabled={stale || state.more === "loading"}
              >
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

function Rating({ value }: { value: number }) {
  return (
    <>
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="text-accent size-2.75"
        aria-hidden="true"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
      <span className="sr-only">Оценка TMDB: </span>
      {value.toFixed(1)}
    </>
  );
}

function Skeleton() {
  return (
    <div role="status">
      <span className="sr-only">Загрузка каталога</span>
      <div className={gridClass} aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="motion-safe:animate-pulse">
            <div className="rounded-control bg-surface aspect-2/3" />
            <div className="bg-surface mt-3 h-4 w-3/4 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
