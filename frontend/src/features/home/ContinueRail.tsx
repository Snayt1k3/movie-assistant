import { useRef, useState } from "react";
import { Link } from "react-router";
import type { UpNextItem } from "../../api/types";
import { ArrowButton } from "../../components/ArrowButton";
import { formatNumber } from "../../format";
import { Poster } from "../title/Poster";
import { categoryLabels } from "../title/labels";
import { leftLabel, watchedPercent } from "./upNext";

type Props = {
  items: UpNextItem[];
  onNextEpisode: (item: UpNextItem) => void;
};

// Остальные сериалы из «Смотрю». Прокручивается вбок; на десктопе помещаются четыре карточки.
export function ContinueRail({ items, onNextEpisode }: Props) {
  const rowRef = useRef<HTMLUListElement>(null);

  if (items.length === 0) return null;

  function scrollBy(direction: 1 | -1) {
    const row = rowRef.current;
    if (row === null) return;
    row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <section aria-labelledby="continue-heading" className="mt-9 md:mt-14">
      <div className="mb-3.5 flex items-center gap-2.5 md:mb-5 md:gap-3">
        <h2 id="continue-heading" className="text-text text-xl font-extrabold md:text-2xl">
          Продолжить просмотр
        </h2>
        <span className="bg-accent/14 text-accent inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full px-1.75 text-xs font-extrabold tabular-nums md:h-6.5 md:min-w-6.5 md:px-2.25 md:text-[13px]">
          {formatNumber(items.length)}
        </span>
        <div className="flex-1" />
        <Link
          to="/library?tab=watching"
          className="text-accent hover:text-accent-hover focus-visible:outline-accent rounded-sm text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Все
        </Link>
        {items.length > 4 && (
          <div className="ml-2 hidden gap-2 lg:flex">
            <ArrowButton label="Назад" onClick={() => scrollBy(-1)} path="m15 18-6-6 6-6" />
            <ArrowButton label="Вперёд" onClick={() => scrollBy(1)} path="m9 18 6-6-6-6" />
          </div>
        )}
      </div>

      {/* Отрицательные поля: ряд прокручивается до края экрана; на десктопе — в границах страницы */}
      <ul
        ref={rowRef}
        className="-mx-5 flex snap-x scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pb-1 sm:-mx-14 sm:scroll-px-14 sm:px-14 md:gap-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
      >
        {items.map((item) => (
          <li
            key={item.entry.title.id}
            className="w-60 shrink-0 snap-start md:w-67 lg:w-[calc((100%-4.5rem)/4)]"
          >
            <ContinueCard item={item} onNextEpisode={() => onNextEpisode(item)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

type CardProps = { item: UpNextItem; onNextEpisode: () => void };

function ContinueCard({ item, onNextEpisode }: CardProps) {
  const { entry, episode } = item;
  const { title } = entry;

  return (
    <article>
      <div className="rounded-control bg-sunken relative aspect-video overflow-hidden">
        {/* Для клавиатуры и скринридера ссылка одна — на названии */}
        <Link
          to={`/title/${title.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block size-full"
        >
          <Frame backdrop={item.backdrop_path} poster={title.poster_path} title={title.title_ru} />
        </Link>
        <div
          aria-hidden="true"
          className="from-bg/85 pointer-events-none absolute inset-0 bg-linear-to-t to-transparent to-60%"
        />
        <span className="rounded-control pointer-events-none absolute inset-0 ring-1 ring-white/6 ring-inset" />

        {item.is_new && (
          <span className="bg-accent text-on-accent pointer-events-none absolute top-2.5 left-2.5 flex h-5.5 items-center rounded-full px-2.25 text-[11px] font-extrabold">
            Новая серия
          </span>
        )}
        <span className="text-text pointer-events-none absolute bottom-3.5 left-3 text-[13px] font-bold tabular-nums">
          Сезон {episode.season}, серия {episode.number}
        </span>
        <button
          type="button"
          onClick={onNextEpisode}
          aria-label={`Отметить следующую серию «${title.title_ru}»`}
          className="bg-accent text-on-accent hover:bg-accent-hover focus-visible:outline-accent absolute right-2.5 bottom-2.5 grid size-9 cursor-pointer place-items-center rounded-full shadow-[0_6px_16px_rgb(0_0_0/.4)] transition-colors before:absolute before:-inset-1 focus-visible:outline-2 focus-visible:outline-offset-2"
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
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/12"
          aria-hidden="true"
        >
          <div
            className="bg-accent h-full transition-[width] duration-300"
            style={{ width: `${watchedPercent(item)}%` }}
          />
        </div>
      </div>

      <h3 className="text-text mt-3 truncate text-[15px] font-bold">
        <Link
          to={`/title/${title.id}`}
          title={title.title_ru}
          className="hover:text-accent focus-visible:outline-accent focus-visible:outline-2"
        >
          {title.title_ru}
        </Link>
      </h3>
      <p className="text-subtle mt-0.5 truncate text-[13px] tabular-nums">
        {categoryLabels[title.category]} · {leftLabel(item)}
      </p>
    </article>
  );
}

type FrameProps = { backdrop: string | null; poster: string | null; title: string };

// Широкий кадр; нет его — постер, нет и постера — заглушка
function Frame({ backdrop, poster, title }: FrameProps) {
  const [failed, setFailed] = useState(false);
  if (backdrop === null || failed) return <Poster path={poster} title={title} small />;
  return (
    <img
      src={`https://image.tmdb.org/t/p/w780${backdrop}`}
      alt="" // название написано рядом
      loading="lazy"
      onError={() => setFailed(true)}
      className="size-full object-cover"
    />
  );
}
