import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { getReleases } from "../../api/home";
import type { ReleaseItem, Releases } from "../../api/types";
import { ArrowButton } from "../../components/ArrowButton";
import { nearDay } from "../../dates";
import { Poster } from "../title/Poster";
import { categoryLabels, statusDotClasses, statusLabels } from "../title/labels";

type Tab = keyof Releases;

const tabs: { id: Tab; label: string; empty: string }[] = [
  { id: "recent", label: "Уже вышли", empty: "За последний месяц заметных премьер не было" },
  { id: "upcoming", label: "Скоро", empty: "Даты ближайших премьер пока не известны" },
];

// Премьеры всего каталога, а не только библиотеки: фильмы и новые сезоны
export function ReleasesRail({ today }: { today: string }) {
  const [releases, setReleases] = useState<Releases | null>(null); // null — ещё не загрузились
  const [tab, setTab] = useState<Tab>("recent");
  const rowRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let cancelled = false;
    getReleases().then((r) => {
      if (cancelled) return;
      if (r.kind === "ok") setReleases(r.data);
      else console.error(r.message); // без премьер страница остаётся рабочей
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (releases === null || (releases.recent.length === 0 && releases.upcoming.length === 0)) {
    return null;
  }

  function scrollBy(direction: 1 | -1) {
    const row = rowRef.current;
    if (row === null) return;
    row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  }

  const items = releases[tab];

  return (
    <section aria-labelledby="releases-heading" className="mt-9 md:mt-14">
      <div className="mb-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-3 md:mb-5">
        <h2 id="releases-heading" className="text-text text-xl font-extrabold md:text-2xl">
          Премьеры
        </h2>
        <span className="text-subtle hidden text-sm md:inline">фильмы и новые сезоны</span>
        <div className="flex-1" />
        <div
          role="group"
          aria-label="Какие премьеры показать"
          className="bg-surface flex w-full gap-1 rounded-xl p-1 ring-1 ring-white/8 ring-inset sm:w-auto"
        >
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === tab}
              onClick={() => setTab(id)}
              className="text-subtle hover:text-text aria-pressed:bg-line aria-pressed:text-text focus-visible:outline-accent h-10 flex-1 cursor-pointer rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 aria-pressed:font-bold sm:h-8 sm:flex-none"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="hidden gap-2 lg:flex">
          <ArrowButton label="Назад" onClick={() => scrollBy(-1)} path="m15 18-6-6 6-6" />
          <ArrowButton label="Вперёд" onClick={() => scrollBy(1)} path="m9 18 6-6-6-6" />
        </div>
      </div>

      {items.length === 0 ? (
        <p className="rounded-control text-subtle px-6 py-12 text-center text-sm ring-1 ring-white/6 ring-inset">
          {tabs.find(({ id }) => id === tab)?.empty}
        </p>
      ) : (
        // key: другой список начинается с начала, а не с места прокрутки прежнего.
        // Отрицательные поля: ряд прокручивается до края экрана; на десктопе — в границах страницы
        <ul
          key={tab}
          ref={rowRef}
          className="-mx-5 flex snap-x scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pb-1 sm:-mx-14 sm:scroll-px-14 sm:px-14 md:gap-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
        >
          {items.map((item) => (
            <li
              key={item.title.id}
              className="w-32 shrink-0 snap-start md:w-43 lg:w-[calc((100%-7.5rem)/6)]"
            >
              <ReleaseCard item={item} today={today} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReleaseCard({ item, today }: { item: ReleaseItem; today: string }) {
  const { title, library_status: status } = item;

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
        {/* Рамка поверх картинки: сама картинка закрыла бы ring контейнера */}
        <span className="rounded-control pointer-events-none absolute inset-0 ring-1 ring-white/6 ring-inset" />
        <span className="bg-bg/80 text-text pointer-events-none absolute top-2 left-2 flex h-5.5 items-center rounded-full px-2.25 text-[11px] font-bold tabular-nums md:top-2.5 md:left-2.5">
          {nearDay(item.date, today)}
        </span>
        {status !== null && (
          <span className="bg-bg/80 text-text pointer-events-none absolute bottom-2 left-2 flex h-5.5 items-center gap-1.5 rounded-full px-2.25 text-[11px] font-bold md:bottom-2.5 md:left-2.5">
            <span
              className={`size-1.5 rounded-full ${statusDotClasses[status]}`}
              aria-hidden="true"
            />
            {statusLabels[status]}
          </span>
        )}
      </div>

      <h3 className="text-text mt-2.5 truncate text-[13px] font-bold md:mt-3 md:text-[15px]">
        <Link
          to={`/title/${title.id}`}
          title={title.title_ru} // длинное название обрезается многоточием — полное во всплывающей подсказке
          className="hover:text-accent focus-visible:outline-accent focus-visible:outline-2"
        >
          {title.title_ru}
        </Link>
      </h3>
      <p className="text-subtle mt-0.5 truncate text-xs tabular-nums md:text-[13px]">
        {categoryLabels[title.category]}
        {item.season !== null && ` · ${item.season} сезон`}
      </p>
    </article>
  );
}
