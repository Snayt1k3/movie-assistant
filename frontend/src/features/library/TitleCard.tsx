import { Link } from "react-router";
import type { LibraryItem } from "../../api/types";
import { Poster } from "./Poster";
import { statusLabels } from "./tabs";

type Props = {
  item: LibraryItem;
  showStatus: boolean; // нужен там, где вперемешку разные статусы
  onNextEpisode: () => void;
  onEdit: () => void;
};

export function TitleCard({ item, showStatus, onNextEpisode, onEdit }: Props) {
  const { title } = item;
  const total = title.episodes_total;
  // У просмотренного прогресс и так полный, у фильмов серий нет
  const showProgress =
    title.type === "show" && total !== null && total > 0 && item.status !== "completed";

  return (
    <article>
      <div className="rounded-control relative aspect-2/3 overflow-hidden">
        {/* Для клавиатуры и скринридера ссылка одна — на названии */}
        <Link
          to={`/title/${title.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block size-full"
        >
          <Poster path={title.poster_path} title={title.title_ru} />
        </Link>
        {item.rating !== null && (
          <span className="bg-accent text-on-accent pointer-events-none absolute top-2 left-2 grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-sm font-bold tabular-nums">
            <span className="sr-only">Ваша оценка: </span>
            {item.rating}
          </span>
        )}
        {item.is_favorite && (
          <span className="bg-bg/80 text-accent pointer-events-none absolute top-2 right-2 grid size-7 place-items-center rounded-lg">
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden="true">
              <path d="M12 20.5 4.2 12.9a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1z" />
            </svg>
            <span className="sr-only">В избранном</span>
          </span>
        )}
      </div>

      {showProgress && (
        <div className="bg-raised mt-3 h-1.5 overflow-hidden rounded-full" aria-hidden="true">
          <div
            className="bg-accent h-full rounded-full"
            style={{ width: `${Math.min(100, (item.episodes_watched / total) * 100)}%` }}
          />
        </div>
      )}

      <div className="mt-3 flex items-start gap-1">
        <h2 className="text-text line-clamp-2 min-w-0 flex-1 text-[15px] leading-snug font-semibold break-words">
          <Link
            to={`/title/${title.id}`}
            className="hover:text-accent focus-visible:outline-accent focus-visible:outline-2"
          >
            {title.title_ru}
          </Link>
        </h2>
        {/* отрицательные поля: кнопка 44px не раздвигает строку */}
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
      </div>
      <p className="text-subtle mt-1 flex flex-wrap justify-between gap-x-3 text-sm tabular-nums">
        {title.year !== null && <span>{title.year}</span>}
        {showProgress && (
          <span>
            <span className="sr-only">Просмотрено серий: </span>
            {item.episodes_watched} из {total}
          </span>
        )}
      </p>
      {item.status === "watching" && title.type === "show" && (
        <button
          type="button"
          onClick={onNextEpisode}
          aria-label={`Отметить следующую серию «${title.title_ru}»`}
          className="bg-raised text-accent hover:bg-accent hover:text-on-accent focus-visible:outline-accent mt-3 h-11 w-full cursor-pointer rounded-xl text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          +1 серия
        </button>
      )}
      {showStatus && <p className="text-subtle text-sm">{statusLabels[item.status]}</p>}
    </article>
  );
}
