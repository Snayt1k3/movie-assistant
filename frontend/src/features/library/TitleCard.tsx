import type { LibraryItem } from "../../api/types";
import { Poster } from "./Poster";
import { statusLabels } from "./tabs";

type Props = {
  item: LibraryItem;
  showStatus: boolean; // нужен там, где вперемешку разные статусы
};

export function TitleCard({ item, showStatus }: Props) {
  const { title } = item;
  const total = title.episodes_total;
  // У просмотренного прогресс и так полный, у фильмов серий нет
  const showProgress =
    title.type === "show" && total !== null && total > 0 && item.status !== "completed";

  return (
    <article>
      <div className="rounded-control relative aspect-2/3 overflow-hidden">
        <Poster path={title.poster_path} title={title.title_ru} />
        {item.rating !== null && (
          <span className="bg-accent text-on-accent absolute top-2 left-2 grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-sm font-bold tabular-nums">
            <span className="sr-only">Ваша оценка: </span>
            {item.rating}
          </span>
        )}
        {item.is_favorite && (
          <span className="bg-bg/80 text-accent absolute top-2 right-2 grid size-7 place-items-center rounded-lg">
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

      <h2 className="text-text mt-3 line-clamp-2 text-[15px] leading-snug font-semibold">
        {title.title_ru}
      </h2>
      <p className="text-subtle mt-1 flex flex-wrap justify-between gap-x-3 text-sm tabular-nums">
        {title.year !== null && <span>{title.year}</span>}
        {showProgress && (
          <span>
            <span className="sr-only">Просмотрено серий: </span>
            {item.episodes_watched} из {total}
          </span>
        )}
      </p>
      {showStatus && <p className="text-subtle text-sm">{statusLabels[item.status]}</p>}
    </article>
  );
}
