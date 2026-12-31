import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { getTitleReviews, getUserReviews } from "../../api/reviews";
import type { ApiResult } from "../../api/result";
import type { Review, ReviewPage } from "../../api/types";
import { Button } from "../../components/Button";
import { ReviewCard } from "./ReviewCard";
import type { ReviewHeading } from "./ReviewCard";
import { ReviewDialog } from "./ReviewDialog";

type Ready = {
  kind: "ready";
  items: Review[];
  hasMore: boolean;
  more: "idle" | "loading" | "error";
};
type State = { kind: "loading" } | { kind: "error" } | Ready;

// Чьи рецензии: чужие на тайтл или все у пользователя
export type ReviewSource = { kind: "title"; titleId: number } | { kind: "user"; userRef: string };

function fetchPage(source: ReviewSource, offset: number): Promise<ApiResult<ReviewPage>> {
  switch (source.kind) {
    case "title":
      return getTitleReviews(source.titleId, offset);
    case "user":
      return getUserReviews(source.userRef, offset);
    default: {
      const _exhaustive: never = source;
      return _exhaustive;
    }
  }
}

function sourceKey(source: ReviewSource): string {
  return source.kind === "title" ? `title:${source.titleId}` : `user:${source.userRef}`;
}

type Props = {
  source: ReviewSource;
  heading: ReviewHeading;
  editable: boolean; // свои рецензии в профиле можно править
  empty: ReactNode;
  onChanged?: () => void; // рецензию изменили или удалили
};

const gridClass = "grid gap-5 md:grid-cols-2 md:gap-6 xl:grid-cols-3";

export function ReviewList({ source, heading, editable, empty, onChanged }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<Review | null>(null);
  const key = sourceKey(source);

  // key, а не объект source: объект новый на каждом рендере родителя
  useEffect(() => {
    let cancelled = false;
    fetchPage(source, 0).then((r) => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- source описан ключом key
  }, [key, attempt]);

  function updateReady(change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" ? change(prev) : prev));
  }

  async function loadMore() {
    if (state.kind !== "ready") return;
    updateReady((ready) => ({ ...ready, more: "loading" }));
    const r = await fetchPage(source, state.items.length);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady((ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady((ready) => {
      // новая рецензия между запросами сдвигает страницы: убираем повторы
      const known = new Set(ready.items.map((item) => item.id));
      const fresh = r.data.items.filter((item) => !known.has(item.id));
      return {
        ...ready,
        items: [...ready.items, ...fresh],
        hasMore: r.data.has_more,
        more: "idle",
      };
    });
  }

  switch (state.kind) {
    case "loading":
      return (
        <div role="status" className={gridClass}>
          <span className="sr-only">Загрузка рецензий</span>
          {Array.from({ length: 2 }, (_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="bg-surface rounded-card h-56 motion-safe:animate-pulse"
            />
          ))}
        </div>
      );
    case "error":
      return (
        <div role="alert" className="max-w-80">
          <p className="mb-5">Не удалось загрузить рецензии.</p>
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
    case "ready":
      if (state.items.length === 0 && !state.hasMore) return empty;
      return (
        <>
          <ul className={gridClass}>
            {state.items.map((review) => (
              <li key={review.id} className="flex min-w-0">
                <div className="flex w-full min-w-0 flex-col [&>article]:flex-1">
                  <ReviewCard
                    review={review}
                    heading={heading}
                    onEdit={editable ? () => setEditing(review) : undefined}
                  />
                </div>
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
          {editing !== null && (
            <ReviewDialog
              title={editing.title}
              review={editing}
              rating={editing.rating}
              onSaved={(saved) => {
                updateReady((ready) => ({
                  ...ready,
                  items: ready.items.map((x) => (x.id === saved.review.id ? saved.review : x)),
                }));
                setEditing(null);
                onChanged?.();
              }}
              onDeleted={() => {
                updateReady((ready) => ({
                  ...ready,
                  items: ready.items.filter((x) => x.id !== editing.id),
                }));
                setEditing(null);
                onChanged?.();
              }}
              onClose={() => setEditing(null)}
            />
          )}
        </>
      );
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}
