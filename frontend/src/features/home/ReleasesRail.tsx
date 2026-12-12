import { useEffect, useRef, useState } from "react";
import { getReleases } from "../../api/home";
import type { ReleaseItem, Releases } from "../../api/types";
import { ArrowButton } from "../../components/ArrowButton";
import { nearDay } from "../../dates";
import { PosterCard } from "../title/PosterCard";
import { categoryLabels } from "../title/labels";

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
              <PosterCard
                title={item.title}
                status={item.library_status}
                badge={nearDay(item.date, today)}
                meta={releaseMeta(item)}
                heading="h3"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// «Фильм», «Сериал · 2 сезон»
function releaseMeta({ title, season }: ReleaseItem): string {
  const category = categoryLabels[title.category];
  return season === null ? category : `${category} · ${season} сезон`;
}
