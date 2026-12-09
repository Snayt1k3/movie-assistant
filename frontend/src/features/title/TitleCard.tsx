import { Link } from "react-router";
import type { LibraryItem } from "../../api/types";
import { Poster } from "./Poster";
import { categoryLabels, episodesLabel, statusLabels } from "./labels";

type Props = {
  item: LibraryItem;
  showStatus: boolean; // нужен там, где вперемешку разные статусы
  // Действия есть только у своей библиотеки; на чужом профиле карточку смотрят без них
  onNextEpisode?: () => void;
  onEdit?: () => void;
};

// Постер-карточка тайтла из библиотеки: на странице библиотеки и в профиле
export function TitleCard({ item, showStatus, onNextEpisode, onEdit }: Props) {
  const { title } = item;
  const total = title.episodes_total;
  // У просмотренного прогресс и так полный, у фильмов серий нет
  const showProgress =
    title.type === "show" && total !== null && total > 0 && item.status !== "completed";
  const canMarkNext =
    onNextEpisode !== undefined && item.status === "watching" && title.type === "show";

  const meta: string[] = [];
  if (showProgress) {
    meta.push(
      item.episodes_watched > 0
        ? `Серия ${item.episodes_watched} из ${total}`
        : episodesLabel(total),
    );
  } else {
    if (title.year !== null) meta.push(String(title.year));
    if (showStatus) meta.push(statusLabels[item.status]);
  }

  return (
    // @container: бейджи и подписи меньше, когда карточка узкая (3 колонки на телефоне)
    <article className="@container min-w-0">
      <div className="@[9rem]:rounded-control rounded-thumb relative aspect-2/3 overflow-hidden">
        {/* Для клавиатуры и скринридера ссылка одна — на названии */}
        <Link
          to={`/title/${title.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block size-full"
        >
          <Poster path={title.poster_path} title={title.title_ru} />
        </Link>
        {/* Рамка поверх картинки: сама картинка закрыла бы ring контейнера */}
        <span className="@[9rem]:rounded-control rounded-thumb pointer-events-none absolute inset-0 ring-1 ring-white/6 ring-inset" />

        {item.rating !== null && (
          <span className="bg-accent text-on-accent pointer-events-none absolute top-1.5 left-1.5 flex h-5 items-center gap-1 rounded-md px-1.5 text-[11px] font-extrabold tabular-nums @[9rem]:top-2.5 @[9rem]:left-2.5 @[9rem]:h-6.5 @[9rem]:rounded-lg @[9rem]:px-2 @[9rem]:text-[13px]">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="hidden size-2.75 @[9rem]:block"
              aria-hidden="true"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span className="sr-only">Ваша оценка: </span>
            {item.rating}
          </span>
        )}
        {item.is_favorite && (
          <span className="bg-bg/66 text-accent pointer-events-none absolute top-1.5 right-1.5 grid size-5.5 place-items-center rounded-full @[9rem]:top-2.5 @[9rem]:right-2.5 @[9rem]:size-7.5">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              className="size-2.75 @[9rem]:size-3.75"
              aria-hidden="true"
            >
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
            <span className="sr-only">В избранном</span>
          </span>
        )}
        <span className="bg-bg/72 text-text pointer-events-none absolute bottom-1.5 left-1.5 flex h-4.5 items-center rounded-full px-1.5 text-[9px] font-bold tracking-[.06em] uppercase @[9rem]:bottom-2.5 @[9rem]:left-2.5 @[9rem]:h-5.5 @[9rem]:px-2.25 @[9rem]:text-[11px]">
          {categoryLabels[title.category]}
        </span>
        {canMarkNext && (
          <button
            type="button"
            onClick={onNextEpisode}
            aria-label={`Отметить следующую серию «${title.title_ru}»`}
            className="bg-accent text-on-accent hover:bg-accent-hover focus-visible:outline-accent absolute right-2 bottom-2 grid size-8.5 cursor-pointer place-items-center rounded-full shadow-[0_6px_16px_rgba(0,0,0,.4)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 @[9rem]:right-2.5 @[9rem]:bottom-2.5 @[9rem]:size-9"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="size-4.5"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )}
      </div>

      {showProgress && (
        <div
          className="bg-line mt-2 h-1 overflow-hidden rounded-full @[9rem]:mt-3"
          aria-hidden="true"
        >
          <div
            className="bg-accent h-full rounded-full"
            style={{ width: `${Math.min(100, (item.episodes_watched / total) * 100)}%` }}
          />
        </div>
      )}

      <div className="mt-2 flex items-start gap-1 @[9rem]:mt-3">
        <h2 className="text-text line-clamp-2 min-w-0 flex-1 text-[13px] leading-snug font-bold break-words @[9rem]:line-clamp-1 @[9rem]:text-[15px]">
          <Link
            to={`/title/${title.id}`}
            title={title.title_ru} // длинное название обрезается многоточием — полное во всплывающей подсказке
            className="hover:text-accent focus-visible:outline-accent focus-visible:outline-2"
          >
            {title.title_ru}
          </Link>
        </h2>
        {onEdit !== undefined && (
          // отрицательные поля: кнопка 44px не раздвигает строку
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Изменить «${title.title_ru}»`}
            className="hover:text-text focus-visible:outline-accent -my-3 -mr-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-2"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </svg>
          </button>
        )}
      </div>
      {meta.length > 0 && (
        <p
          className={
            showProgress
              ? "text-muted mt-0.5 truncate text-xs tabular-nums @[9rem]:mt-1 @[9rem]:text-[13px]"
              : "text-subtle mt-0.5 truncate text-xs tabular-nums @[9rem]:mt-1 @[9rem]:text-[13px]"
          }
        >
          {meta.join(" · ")}
        </p>
      )}
    </article>
  );
}
