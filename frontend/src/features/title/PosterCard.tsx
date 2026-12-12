import type { ReactNode } from "react";
import { Link } from "react-router";
import type { LibraryStatus, TitleSearchItem } from "../../api/types";
import { Poster } from "./Poster";
import { statusDotClasses, statusLabels } from "./labels";

type Props = {
  title: TitleSearchItem["title"];
  status: LibraryStatus | null; // null — тайтла нет в библиотеке
  badge?: ReactNode; // в углу постера: дата премьеры, оценка
  meta: string; // строка под названием
  heading: "h2" | "h3"; // уровень заголовка зависит от страницы
};

// Постер тайтла из каталога, которого может не быть в библиотеке. Для библиотеки — TitleCard
export function PosterCard({ title, status, badge, meta, heading: Heading }: Props) {
  return (
    <article className="min-w-0">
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
        {/* Рамка поверх картинки: сама картинка закрыла бы ring контейнера */}
        <span className="rounded-control pointer-events-none absolute inset-0 ring-1 ring-white/6 ring-inset" />
        {badge !== undefined && (
          <span className="bg-bg/80 text-text pointer-events-none absolute top-2 left-2 flex h-5.5 items-center gap-1 rounded-full px-2.25 text-[11px] font-bold tabular-nums md:top-2.5 md:left-2.5">
            {badge}
          </span>
        )}
        {status !== null && (
          <span className="bg-bg/80 text-text pointer-events-none absolute bottom-2 left-2 flex h-5.5 items-center gap-1.5 rounded-full px-2 text-[10px] font-bold md:bottom-2.5 md:left-2.5 md:px-2.25 md:text-[11px]">
            <span
              className={`size-1.5 rounded-full ${statusDotClasses[status]}`}
              aria-hidden="true"
            />
            {statusLabels[status]}
          </span>
        )}
      </div>

      <Heading className="text-text mt-2.5 truncate text-[13px] font-bold md:mt-3 md:text-[15px]">
        <Link
          to={`/title/${title.id}`}
          title={title.title_ru} // длинное название обрезается многоточием — полное во всплывающей подсказке
          className="hover:text-accent focus-visible:outline-accent focus-visible:outline-2"
        >
          {title.title_ru}
        </Link>
      </Heading>
      <p className="text-subtle mt-0.5 truncate text-xs tabular-nums md:text-[13px]">{meta}</p>
    </article>
  );
}
