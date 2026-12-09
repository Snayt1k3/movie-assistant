import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { getLibrary, markNextEpisode } from "../../api/library";
import type { LibraryItem, Profile } from "../../api/types";
import { formatNumber } from "../../format";
import { nextEpisodeNotice } from "../library/nextEpisode";
import { TitleCard } from "../title/TitleCard";
import { firstName } from "./tabs";

type Props = {
  profile: Profile;
  version: number; // растёт при изменениях библиотеки — пора перечитать ряд
  onChanged: () => void;
  notify: (text: string) => void;
};

// Ряд постеров со статусом «Смотрю». Прокручивается вбок; на десктопе ещё и стрелками.
export function WatchingRail({ profile, version, onChanged, notify }: Props) {
  const userRef = String(profile.id);
  const [items, setItems] = useState<LibraryItem[] | null>(null); // null — ещё не загрузились
  const rowRef = useRef<HTMLUListElement>(null);
  const marking = useRef(new Set<number>()); // тайтлы, по которым «+1» ещё выполняется

  // Ряд не сбрасываем на время запроса: при обновлении карточки остаются на месте
  useEffect(() => {
    let cancelled = false;
    getLibrary(userRef, { status: "watching" }, 0).then((r) => {
      if (cancelled) return;
      if (r.kind === "ok") setItems(r.data.items);
      else console.error(r.message); // без ряда страница остаётся рабочей
    });
    return () => {
      cancelled = true;
    };
  }, [userRef, version]);

  async function handleNextEpisode(item: LibraryItem) {
    const { id } = item.title;
    if (marking.current.has(id)) return;
    marking.current.add(id);
    const r = await markNextEpisode(id);
    marking.current.delete(id);

    if (r.kind === "ok") {
      const updated = r.item;
      // Досмотрел последнюю серию — тайтл уходит из «Смотрю»
      setItems((prev) =>
        prev === null
          ? prev
          : updated.status === "watching"
            ? prev.map((x) => (x.title.id === id ? updated : x))
            : prev.filter((x) => x.title.id !== id),
      );
      onChanged();
    }
    if (r.kind === "error") console.error(r.message);
    notify(nextEpisodeNotice(item, r));
  }

  function scrollBy(direction: 1 | -1) {
    const row = rowRef.current;
    if (row === null) return;
    row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  }

  if (items === null || items.length === 0) return null;

  const heading = profile.is_me ? "Смотрю сейчас" : `${firstName(profile.display_name)} смотрит`;

  return (
    <section aria-labelledby="watching-heading" className="mt-8 md:mt-14">
      <div className="mb-3.5 flex items-center gap-2.5 md:mb-5.5 md:gap-3">
        <h2 id="watching-heading" className="text-text text-xl font-extrabold md:text-2xl">
          {heading}
        </h2>
        <span className="bg-accent/14 text-accent inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full px-1.75 text-xs font-extrabold tabular-nums md:h-6.5 md:min-w-6.5 md:px-2.25 md:text-[13px]">
          {formatNumber(profile.stats?.library.watching ?? items.length)}
        </span>
        <div className="flex-1" />
        <Link
          to="?status=watching"
          className="text-accent hover:text-accent-hover focus-visible:outline-accent rounded-sm text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 md:hidden"
        >
          Все
        </Link>
        <div className="hidden gap-2 md:flex">
          <ArrowButton label="Назад" onClick={() => scrollBy(-1)} path="m15 18-6-6 6-6" />
          <ArrowButton label="Вперёд" onClick={() => scrollBy(1)} path="m9 18 6-6-6-6" />
        </div>
      </div>

      {/* Отрицательные поля: ряд прокручивается до края экрана */}
      <ul
        ref={rowRef}
        className="-mx-5 flex snap-x scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pb-1 sm:-mx-14 sm:scroll-px-14 sm:px-14 md:gap-6"
      >
        {items.map((item) => (
          <li key={item.title.id} className="w-32 shrink-0 snap-start md:w-43">
            <TitleCard
              item={item}
              showStatus={false}
              onNextEpisode={profile.is_me ? () => void handleNextEpisode(item) : undefined}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

type ArrowProps = { label: string; onClick: () => void; path: string };

function ArrowButton({ label, onClick, path }: ArrowProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="bg-surface text-muted hover:text-text focus-visible:outline-accent grid size-11 cursor-pointer place-items-center rounded-full ring-1 ring-white/10 ring-inset focus-visible:outline-2 focus-visible:outline-offset-2"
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
        <path d={path} />
      </svg>
    </button>
  );
}
