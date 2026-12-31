import { useEffect, useState } from "react";
import { Link } from "react-router";
import { getFeed } from "../../api/feed";
import type { FeedItem } from "../../api/types";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { FeedCard } from "./FeedCard";

type Ready = {
  kind: "ready";
  items: FeedItem[];
  cursor: string | null; // null — дальше ничего нет
  more: "idle" | "loading" | "error";
};
type State = { kind: "loading" } | { kind: "error" } | Ready;

function isEmpty({ items, cursor }: Ready): boolean {
  return items.length === 0 && cursor === null;
}

export function FeedPage() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getFeed(null).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setState({ kind: "error" });
        return;
      }
      setState({ kind: "ready", items: r.data.items, cursor: r.data.next_cursor, more: "idle" });
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function updateReady(change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" ? change(prev) : prev));
  }

  async function loadMore(cursor: string) {
    updateReady((ready) => ({ ...ready, more: "loading" }));
    const r = await getFeed(cursor);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady((ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady((ready) => {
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

  return (
    <main className="max-w-180 pt-6 pb-16 md:pt-11">
      <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
        <h1 className="text-text font-serif text-[40px] leading-none md:text-[56px]">Лента</h1>
        {/* В пустой ленте есть своя кнопка */}
        {state.kind === "ready" && !isEmpty(state) && (
          <Link
            to="/people"
            className="text-accent hover:text-accent-hover focus-visible:outline-accent rounded-sm py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Найти людей
          </Link>
        )}
      </div>
      <FeedContent
        state={state}
        onRetry={() => {
          setState({ kind: "loading" });
          setAttempt((n) => n + 1);
        }}
        onMore={(cursor) => void loadMore(cursor)}
      />
    </main>
  );
}

type ContentProps = {
  state: State;
  onRetry: () => void;
  onMore: (cursor: string) => void;
};

function FeedContent({ state, onRetry, onMore }: ContentProps) {
  switch (state.kind) {
    case "loading":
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
    case "error":
      return (
        <div role="alert" className="max-w-80">
          <p className="mb-5">Не удалось загрузить ленту.</p>
          <Button type="button" onClick={onRetry}>
            Повторить
          </Button>
        </div>
      );
    case "ready": {
      if (isEmpty(state)) {
        return (
          <div className="bg-surface rounded-card flex flex-col items-start gap-3 p-6 ring-1 ring-white/6 ring-inset md:p-8">
            <h2 className="text-text font-serif text-[28px] leading-tight">Пока тихо</h2>
            <p className="max-w-120 text-sm leading-relaxed">
              Здесь появятся просмотры, оценки и рецензии людей, на которых вы подписаны. Найдите
              друзей по имени или @имени.
            </p>
            <div className="mt-2">
              <ButtonLink to="/people">Найти людей</ButtonLink>
            </div>
          </div>
        );
      }
      const { items, cursor, more } = state;
      return (
        <>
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
              <Button type="button" onClick={() => onMore(cursor)} disabled={more === "loading"}>
                {more === "loading" ? "Загружаем…" : "Показать ещё"}
              </Button>
            </div>
          )}
        </>
      );
    }
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}
