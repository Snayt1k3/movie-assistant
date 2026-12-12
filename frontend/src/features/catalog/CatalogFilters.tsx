import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { SEARCH_MAX, SEARCH_MIN } from "../../api/titles";
import type { Genre } from "../../api/types";
import {
  catalogQuery,
  categories,
  countries,
  genreLabels,
  genres,
  hiddenCount,
  noFilters,
  orderedYears,
  parseSort,
  ratings,
  sorts,
  years,
} from "./filters";
import type { Filters } from "./filters";

type Props = { filters: Filters; onChange: (filters: Filters) => void };

export function CatalogFilters({ filters, onChange }: Props) {
  const [open, setOpen] = useState(false); // списки на телефоне; на широком экране видны всегда
  const hidden = hiddenCount(filters);
  const genresRef = useRef<HTMLDivElement>(null);

  // Открыли ссылку с жанром, а на телефоне он за краем ряда. Только при открытии: потом ряд
  // двигался бы под пальцем. Не scrollIntoView: вместе с рядом поехала бы вся страница
  useEffect(() => {
    const row = genresRef.current;
    const chosen = row?.querySelector("[aria-pressed=true]");
    if (!row || !chosen) return;
    const rowBox = row.getBoundingClientRect();
    const box = chosen.getBoundingClientRect();
    row.scrollLeft += box.left + box.width / 2 - (rowBox.left + rowBox.width / 2);
  }, []);

  function change(part: Partial<Filters>) {
    onChange({ ...filters, ...part });
  }

  function toggleGenre(genre: Genre) {
    change({
      genres: filters.genres.includes(genre)
        ? filters.genres.filter((g) => g !== genre)
        : [...filters.genres, genre],
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row">
        <QueryField q={filters.q} onSearch={(q) => change({ q })} />
        <div
          role="group"
          aria-label="Что искать"
          className="bg-surface flex gap-1 rounded-xl p-1 ring-1 ring-white/8 ring-inset"
        >
          {categories.map(({ value, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={value === filters.category}
              onClick={() => change({ category: value })}
              className="text-subtle hover:text-text aria-pressed:bg-line aria-pressed:text-text focus-visible:outline-accent h-10 flex-1 cursor-pointer rounded-[9px] px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 aria-pressed:font-bold md:px-4"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* На телефоне жанры — одной строкой, которая прокручивается до края экрана */}
      <div
        ref={genresRef}
        role="group"
        aria-label="Жанры"
        className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {genres.map((genre) => (
          <button
            key={genre}
            type="button"
            aria-pressed={filters.genres.includes(genre)}
            onClick={() => toggleGenre(genre)}
            className="bg-surface hover:text-text focus-visible:outline-accent aria-pressed:bg-accent aria-pressed:text-on-accent h-10 shrink-0 cursor-pointer rounded-full px-3.5 text-[13px] font-semibold ring-1 ring-white/8 transition-shadow ring-inset hover:ring-white/24 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:ring-0 md:h-9"
          >
            {genreLabels[genre]}
          </button>
        ))}
      </div>

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="rounded-control bg-surface text-text focus-visible:outline-accent h-11 cursor-pointer text-sm font-bold ring-1 ring-white/8 ring-inset focus-visible:outline-2 md:hidden"
      >
        {open ? "Скрыть фильтры" : "Годы, страна, оценка"}
        {!open && hidden > 0 && <span className="text-accent"> · {hidden}</span>}
      </button>

      <div
        className={`${open ? "grid" : "hidden"} grid-cols-2 gap-x-3 gap-y-3.5 md:flex md:flex-wrap md:items-end`}
      >
        <Select
          label="Год с"
          value={filters.yearFrom}
          onChange={(v) => change(orderedYears(toNumber(v), filters.yearTo))}
        >
          <option value="">Любой</option>
          {years.map((year) => (
            <option key={year}>{year}</option>
          ))}
        </Select>
        <Select
          label="Год по"
          value={filters.yearTo}
          onChange={(v) => change(orderedYears(filters.yearFrom, toNumber(v)))}
        >
          <option value="">Любой</option>
          {years.map((year) => (
            <option key={year}>{year}</option>
          ))}
        </Select>
        <Select
          label="Страна"
          value={filters.country}
          onChange={(v) => change({ country: v === "" ? null : v })}
        >
          <option value="">Любая</option>
          {countries.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          label="Оценка TMDB"
          value={filters.ratingFrom}
          onChange={(v) => change({ ratingFrom: toNumber(v) })}
        >
          <option value="">Любая</option>
          {ratings.map((rating) => (
            <option key={rating} value={rating}>
              от {rating}
            </option>
          ))}
        </Select>
        {/* При поиске по названию порядок задаёт совпадение */}
        {filters.q === "" && (
          <Select
            label="Сначала"
            value={filters.sort}
            onChange={(v) => change({ sort: parseSort(v) })}
          >
            {sorts.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        )}
        {catalogQuery(filters) !== "" && (
          <button
            type="button"
            onClick={() => onChange(noFilters)}
            className="text-accent hover:text-accent-hover focus-visible:outline-accent h-11 cursor-pointer self-end rounded-sm px-2 text-sm font-bold focus-visible:outline-2"
          >
            Сбросить всё
          </button>
        )}
      </div>
    </div>
  );
}

type QueryProps = { q: string; onSearch: (q: string) => void };

// Набранное уходит в адрес после паузы, чтобы не искать на каждую букву
function QueryField({ q, onSearch }: QueryProps) {
  const [text, setText] = useState(q);
  const [sent, setSent] = useState(q); // что отправили отсюда
  const [shown, setShown] = useState(q);

  // Запрос сменили снаружи: сброс, поиск в шапке, «назад». Своё же изменение текст не трогает,
  // иначе стёрлись бы пробел или буквы, набранные за это время
  if (q !== shown) {
    setShown(q);
    if (q !== sent) {
      setSent(q);
      setText(q);
    }
  }

  const trimmed = text.trim();
  const next = trimmed.length >= SEARCH_MIN ? trimmed : "";
  useEffect(() => {
    if (next === q) return;
    const timer = setTimeout(() => {
      setSent(next);
      onSearch(next);
    }, 300);
    return () => clearTimeout(timer);
  }, [next, q, onSearch]);

  return (
    <input
      type="search"
      aria-label="Название"
      placeholder="Название"
      autoComplete="off"
      maxLength={SEARCH_MAX}
      value={text}
      onChange={(e) => setText(e.currentTarget.value)}
      className="rounded-control bg-surface text-text placeholder:text-subtle focus:ring-accent h-12 w-full min-w-0 px-4 text-base ring-1 ring-white/15 outline-hidden ring-inset focus:ring-2"
    />
  );
}

type SelectProps = {
  label: string;
  value: string | number | null;
  onChange: (value: string) => void;
  children: ReactNode;
};

function Select({ label, value, onChange, children }: SelectProps) {
  return (
    <label className="text-subtle block min-w-0 text-xs font-semibold md:w-40">
      {label}
      <span className="relative mt-1.5 block">
        {/* text-base на телефоне: при меньшем размере iOS приближает страницу на фокусе */}
        <select
          value={value ?? ""}
          onChange={(e) => onChange(e.currentTarget.value)}
          className="bg-surface text-text focus-visible:outline-accent h-11 w-full cursor-pointer appearance-none truncate rounded-xl pr-9 pl-3.5 text-base font-semibold ring-1 ring-white/8 ring-inset hover:ring-white/24 focus-visible:outline-2 md:text-sm"
        >
          {children}
        </select>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-subtle pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </label>
  );
}

function toNumber(value: string): number | null {
  return value === "" ? null : Number(value);
}
