import { useEffect, useRef, useState } from "react";
import { getPeople } from "../../api/people";
import type { UserListItem } from "../../api/types";
import { Button } from "../../components/Button";
import { PersonRow } from "./PersonRow";

type Ready = {
  kind: "ready";
  source: string; // чей это список: пока грузится другой, на экране остаётся прежний
  load: number; // номер загрузки: догрузка не должна дописать страницу к уже другому списку
  items: UserListItem[];
  offset: number; // откуда брать следующую страницу
  hasMore: boolean;
  more: "idle" | "loading" | "error"; // догрузка следующей страницы
};

type State = { kind: "loading" } | { kind: "error"; source: string } | Ready;

type Props = {
  source: string; // см. searchSource и followSource
  empty: string;
  onFollowed?: () => void;
  notify: (text: string) => void;
};

export function PeopleList({ source, empty, onFollowed, notify }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const loads = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const load = ++loads.current;
    getPeople(source, 0).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setState({ kind: "error", source });
        return;
      }
      const { items, has_more: hasMore } = r.data;
      setState({ kind: "ready", source, load, items, offset: items.length, hasMore, more: "idle" });
    });
    return () => {
      cancelled = true;
    };
  }, [source, attempt]);

  // Список мог измениться, пока шёл запрос, поэтому дальше только setState(prev => …)
  function updateReady(load: number, change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" && prev.load === load ? change(prev) : prev));
  }

  async function loadMore({ source, load, offset }: Ready) {
    updateReady(load, (ready) => ({ ...ready, more: "loading" }));
    const r = await getPeople(source, offset);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady(load, (ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady(load, (ready) => {
      // Между запросами кто-то мог сменить имя, и страницы пересекутся
      const known = new Set(ready.items.map((person) => person.id));
      const fresh = r.data.items.filter((person) => !known.has(person.id));
      return {
        ...ready,
        items: [...ready.items, ...fresh],
        offset: offset + r.data.items.length,
        hasMore: r.data.has_more,
        more: "idle",
      };
    });
  }

  // Без проверки load: человек мог остаться и в новом списке
  function setFollowed(id: number, isFollowing: boolean) {
    setState((prev) => {
      if (prev.kind !== "ready") return prev;
      const items = prev.items.map((person) =>
        person.id === id ? { ...person, is_following: isFollowing } : person,
      );
      return { ...prev, items };
    });
  }

  switch (state.kind) {
    case "loading":
      return <Skeleton />;
    case "error":
      if (state.source !== source) return <Skeleton />; // ошибка была у прежнего списка
      return (
        <div role="alert" className="max-w-80">
          <p className="mb-5">Не удалось загрузить список.</p>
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
      const stale = state.source !== source; // на экране ещё прежний список
      return (
        // Приглушаем с задержкой: быстрый ответ успеет прийти раньше, и ничего не мигнёт
        <div
          aria-busy={stale}
          className={stale ? "opacity-50 transition-opacity delay-150 duration-200" : undefined}
        >
          <p role="status" className={state.items.length === 0 ? "text-sm" : "sr-only"}>
            {state.items.length === 0 ? empty : `Показано: ${state.items.length}`}
          </p>
          <ul className="divide-y divide-white/8">
            {state.items.map((person) => (
              <li key={person.id}>
                <PersonRow
                  person={person}
                  onFollowed={(isFollowing) => {
                    setFollowed(person.id, isFollowing);
                    onFollowed?.();
                  }}
                  notify={notify}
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

function Skeleton() {
  return (
    <div role="status">
      <span className="sr-only">Загрузка списка</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 py-3">
            <div className="bg-surface size-12 rounded-full" />
            <div className="bg-surface h-4 w-40 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
