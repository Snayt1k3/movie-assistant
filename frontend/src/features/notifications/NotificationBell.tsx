import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { markNextEpisode } from "../../api/library";
import { getNotifications, getUnread, markRead } from "../../api/notifications";
import type { Notification } from "../../api/types";
import { nearDay, todayIn } from "../../dates";
import { plural } from "../../format";
import { Poster } from "../title/Poster";
import { notificationText } from "./text";

type Ready = {
  kind: "ready";
  items: Notification[];
  hasMore: boolean;
  more: "idle" | "loading" | "error";
};
type State = { kind: "loading" } | { kind: "error" } | Ready;

type Props = {
  timeZone: string;
  onEpisodeMarked: () => void; // открытая страница показывает старый прогресс
};

const panelId = "notifications";

const textButtonClass =
  "text-accent hover:text-accent-hover focus-visible:outline-accent h-11 cursor-pointer rounded-sm px-2 text-sm font-bold focus-visible:outline-2 disabled:cursor-default disabled:opacity-60";

// Колокольчик в шапке и список под ним. Открыли список — показанное считается прочитанным
export function NotificationBell({ timeZone, onEpisodeMarked }: Props) {
  const [unread, setUnread] = useState(0);
  const [state, setState] = useState<State>({ kind: "loading" });
  const panel = useRef<HTMLDivElement>(null);

  // Новые уведомления появляются раз в день, поэтому хватает проверки при возвращении на вкладку
  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (document.visibilityState !== "visible") return;
      const r = await getUnread();
      if (cancelled) return;
      if (r.kind === "ok") setUnread(r.data.unread);
      else console.error(r.message); // колокольчик без точки — не повод показывать ошибку
    }
    void check();
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  function updateReady(change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" ? change(prev) : prev));
  }

  async function load() {
    const r = await getNotifications(0);
    if (r.kind === "error") {
      console.error(r.message);
      setState({ kind: "error" });
      return;
    }
    const { items, has_more, unread } = r.data;
    setState({ kind: "ready", items, hasMore: has_more, more: "idle" });
    setUnread(unread);
    if (unread === 0 || items.length === 0) return;

    const read = await markRead(items[0].id);
    if (read.kind === "ok") setUnread(read.data.unread);
    else console.error(read.message);
  }

  async function loadMore() {
    if (state.kind !== "ready") return;
    updateReady((ready) => ({ ...ready, more: "loading" }));
    const r = await getNotifications(state.items.length);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady((ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady((ready) => {
      // новое уведомление между запросами сдвигает страницы: убираем повторы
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

  function handleMarked(marked: Notification) {
    updateReady((ready) => ({
      ...ready,
      items: ready.items.map((item) => (item.id === marked.id ? afterMark(item) : item)),
    }));
    onEpisodeMarked();
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-label={
          unread === 0
            ? "Уведомления"
            : `Уведомления, ${plural(unread, ["новое", "новых", "новых"])}`
        }
        className="bg-surface hover:text-text focus-visible:outline-accent relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full ring-1 ring-white/6 [anchor-name:--notifications] ring-inset focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4.5"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="bg-accent ring-surface absolute top-2.25 right-2.5 size-2 rounded-full ring-2"
          />
        )}
      </button>

      {/* На телефоне — во всю ширину под шапкой, шире — под колокольчиком правым краем к нему */}
      <div
        ref={panel}
        id={panelId}
        popover="auto"
        role="dialog"
        aria-labelledby="notifications-heading"
        onToggle={(e) => {
          if (e.newState === "open") void load();
        }}
        className="rounded-card bg-raised text-muted inset-x-3 top-18 m-0 max-h-[calc(100dvh-10rem)] w-auto overflow-y-auto overscroll-contain p-2 shadow-2xl ring-1 shadow-black ring-white/15 sm:right-14 sm:left-auto sm:max-h-[min(36rem,calc(100dvh-6rem))] sm:w-96 sm:supports-[position-area:bottom]:inset-auto sm:supports-[position-area:bottom]:mt-2 sm:supports-[position-area:bottom]:[position-anchor:--notifications] sm:supports-[position-area:bottom]:[position-area:bottom_span-left]"
      >
        <h2
          id="notifications-heading"
          className="text-text px-3 pt-2.5 pb-2 text-lg font-extrabold"
        >
          Уведомления
        </h2>
        <PanelContent
          state={state}
          today={todayIn(timeZone)}
          onRetry={() => {
            setState({ kind: "loading" });
            void load();
          }}
          onMore={() => void loadMore()}
          onOpen={() => panel.current?.hidePopover()}
          onMarked={handleMarked}
        />
      </div>
    </>
  );
}

// Следующей станет соседняя серия, если она из этого же уведомления
function afterMark(item: Notification): Notification {
  const { next_episode: next, last_episode: last } = item;
  const hasNext = next !== null && last !== null && next < last;
  return { ...item, next_episode: hasNext ? next + 1 : null };
}

type ContentProps = {
  state: State;
  today: string;
  onRetry: () => void;
  onMore: () => void;
  onOpen: () => void;
  onMarked: (item: Notification) => void;
};

function PanelContent({ state, today, onRetry, onMore, onOpen, onMarked }: ContentProps) {
  switch (state.kind) {
    case "loading":
      return (
        <p role="status" className="px-3 pt-2 pb-4 text-sm">
          Загружаем…
        </p>
      );
    case "error":
      return (
        <div role="alert" className="px-3 pt-2 pb-2 text-sm">
          <p>Не удалось загрузить уведомления.</p>
          <button type="button" onClick={onRetry} className={`${textButtonClass} -ml-2`}>
            Повторить
          </button>
        </div>
      );
    case "ready":
      if (state.items.length === 0) {
        return (
          <p className="px-3 pt-1 pb-4 text-sm">
            Пока пусто. Сообщим, когда выйдут новые серии из «Смотрю» и премьеры из «Запланировано».
          </p>
        );
      }
      return (
        <>
          <ul className="space-y-1">
            {state.items.map((item) => (
              <li key={item.id}>
                <Row item={item} today={today} onOpen={onOpen} onMarked={onMarked} />
              </li>
            ))}
          </ul>
          {state.hasMore && (
            <div className="pt-1 text-center">
              {state.more === "error" && (
                <p role="alert" className="text-danger pt-2 text-sm">
                  Не удалось загрузить продолжение.
                </p>
              )}
              <button
                type="button"
                onClick={onMore}
                disabled={state.more === "loading"}
                className={textButtonClass}
              >
                {state.more === "loading" ? "Загружаем…" : "Показать ещё"}
              </button>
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

type RowProps = {
  item: Notification;
  today: string;
  onOpen: () => void;
  onMarked: (item: Notification) => void;
};

function Row({ item, today, onOpen, onMarked }: RowProps) {
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");

  async function mark() {
    setStatus("saving");
    const r = await markNextEpisode(item.title.id);
    if (r.kind === "error") {
      console.error(r.message);
      setStatus("error");
      return;
    }
    // no_episode — серию уже отметили, например в другой вкладке
    setStatus("idle");
    onMarked(item);
  }

  return (
    <div className={`rounded-control ${item.is_read ? "" : "bg-accent/7"}`}>
      <Link
        to={`/title/${item.title.id}`}
        onClick={onOpen}
        className="rounded-control focus-visible:outline-accent flex items-center gap-3 p-2.5 hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <span className="h-15 w-10 shrink-0 overflow-hidden rounded-md">
          <Poster path={item.title.poster_path} title={item.title.title_ru} small />
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-text line-clamp-2 text-sm font-bold break-words">
            {item.title.title_ru}
            {!item.is_read && <span className="sr-only">, новое</span>}
          </span>
          <span className="block text-[13px] tabular-nums">{notificationText(item)}</span>
          <span className="text-subtle block text-xs">{nearDay(item.date, today)}</span>
        </span>
      </Link>
      {item.next_episode !== null && (
        <div className="-mt-2 pb-1 pl-13.5">
          <button
            type="button"
            onClick={() => void mark()}
            disabled={status === "saving"}
            className={textButtonClass}
          >
            {status === "saving" ? "Отмечаем…" : `Отметить E${item.next_episode}`}
          </button>
          {status === "error" && (
            <span role="alert" className="text-danger text-xs">
              Не удалось отметить.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
