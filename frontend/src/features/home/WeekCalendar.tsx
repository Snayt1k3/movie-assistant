import { useEffect, useState } from "react";
import { Link } from "react-router";
import { getCalendar } from "../../api/home";
import type { CalendarItem, EpisodeState } from "../../api/types";
import { ArrowButton } from "../../components/ArrowButton";
import { Poster } from "../title/Poster";
import { rowCode, rowsByDay, stateClasses, stateLabels } from "./calendar";
import type { CalendarRow } from "./calendar";
import {
  addDays,
  dayNumber,
  longDate,
  weekDays,
  weekRange,
  weekStart,
  weekdayShort,
} from "../../dates";

// items: null — загрузить не удалось
type Week = { start: string; items: CalendarItem[] | null };

type Props = {
  today: string;
  items: CalendarItem[] | null; // текущая неделя: её загружает страница
  version: number; // растёт после отметки серии: остальные недели перечитать
  onRetry: () => void;
};

export function WeekCalendar({ today, items, version, onRetry }: Props) {
  const current = weekStart(today);
  const [offset, setOffset] = useState(0); // на сколько недель отлистали
  const [loaded, setLoaded] = useState<Week | null>(null);
  const [attempt, setAttempt] = useState(0);
  const start = addDays(current, offset * 7);

  useEffect(() => {
    if (start === current) return;
    let cancelled = false;
    getCalendar(start, addDays(start, 6)).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") console.error(r.message);
      setLoaded({ start, items: r.kind === "ok" ? r.data : null });
    });
    return () => {
      cancelled = true;
    };
  }, [start, current, version, attempt]);

  // Пока грузится другая неделя, остаётся прежняя: иначе сетка мигала бы пустотой
  const week: Week = start === current ? { start, items } : (loaded ?? { start: current, items });
  const stale = week.start !== start;

  return (
    <section
      aria-labelledby="calendar-heading"
      className="bg-surface rounded-card mt-9 p-4.5 ring-1 ring-white/6 ring-inset md:mt-14 lg:p-7"
    >
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <h2 id="calendar-heading" className="text-text text-xl font-extrabold md:text-2xl">
          Новые серии
        </h2>
        <span className="text-subtle hidden text-sm md:inline">из вашей библиотеки</span>
        <div className="flex-1" />
        {offset !== 0 && (
          <button
            type="button"
            onClick={() => setOffset(0)}
            className="text-accent hover:text-accent-hover focus-visible:outline-accent h-11 cursor-pointer rounded-sm px-2 text-sm font-bold focus-visible:outline-2"
          >
            Сегодня
          </button>
        )}
        <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto">
          <ArrowButton
            label="Предыдущая неделя"
            onClick={() => setOffset((n) => n - 1)}
            path="m15 18-6-6 6-6"
          />
          <span
            aria-live="polite"
            className="text-text min-w-32 text-center text-sm font-bold tabular-nums lg:min-w-44"
          >
            {weekRange(start)}
          </span>
          <ArrowButton
            label="Следующая неделя"
            onClick={() => setOffset((n) => n + 1)}
            path="m9 18 6-6-6-6"
          />
        </div>
      </div>

      {week.items === null ? (
        <div role="alert" className="mt-5 flex min-h-55 flex-col items-start justify-center gap-2">
          <p>Не удалось загрузить календарь.</p>
          <button
            type="button"
            onClick={() => (offset === 0 ? onRetry() : setAttempt((n) => n + 1))}
            className="text-accent hover:text-accent-hover focus-visible:outline-accent h-11 cursor-pointer rounded-sm font-bold focus-visible:outline-2"
          >
            Повторить
          </button>
        </div>
      ) : (
        <div
          aria-busy={stale}
          className={stale ? "opacity-50 transition-opacity delay-150 duration-200" : undefined}
        >
          <WeekView start={week.start} today={today} items={week.items} />
        </div>
      )}
    </section>
  );
}

type ViewProps = { start: string; today: string; items: CalendarItem[] };

function WeekView({ start, today, items }: ViewProps) {
  const days = weekDays(start);
  const rows = rowsByDay(items);

  return (
    <>
      <WeekColumns days={days} today={today} rows={rows} />
      {/* key: у другой недели выбранный день свой */}
      <WeekAgenda key={start} days={days} today={today} rows={rows} />
      <div className="text-subtle text-[13px]">
        {items.length === 0 ? (
          <p className="mt-5">
            На этой неделе ничего не выходит. Здесь появятся серии из «Смотрю» и «Запланировано».
          </p>
        ) : (
          // Точки без подписей только в колонках десктопа
          <ul className="mt-5 hidden flex-wrap gap-x-6 gap-y-1.5 lg:flex">
            <Legend state="aired" label="Вышла, не отмечена" />
            <Legend state="watched" label="Просмотрена" />
            <Legend state="upcoming" label="Скоро" />
          </ul>
        )}
      </div>
    </>
  );
}

function Legend({ state, label }: { state: EpisodeState; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${stateClasses[state].dot}`} />
      {label}
    </li>
  );
}

type DaysProps = { days: string[]; today: string; rows: Map<string, CalendarRow[]> };

// Десктоп: семь колонок
function WeekColumns({ days, today, rows }: DaysProps) {
  return (
    <ol className="mt-5.5 hidden grid-cols-7 gap-2.5 lg:grid">
      {days.map((day) => {
        const isToday = day === today;
        const list = rows.get(day) ?? [];
        return (
          <li
            key={day}
            aria-current={isToday ? "date" : undefined}
            className={`min-h-55 min-w-0 rounded-2xl p-2 pt-3 ring-inset ${isToday ? "bg-accent/6 ring-accent/60 ring-[1.5px]" : "bg-bg/45 ring-1 ring-white/5"}`}
          >
            <p
              className={`flex items-baseline justify-between px-1 ${isToday ? "text-accent" : "text-text"}`}
            >
              <span
                className={`text-xs font-semibold tracking-[.14em] uppercase ${isToday ? "" : "text-subtle"}`}
              >
                {weekdayShort(day)}
                {isToday && <span className="sr-only">, сегодня</span>}
              </span>
              <span className="font-serif text-[30px] leading-none">{dayNumber(day)}</span>
            </p>
            {list.length > 0 && (
              <ul className="mt-2.5 space-y-2">
                {list.map((row) => (
                  <li key={row.key}>
                    <ColumnRow row={row} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function ColumnRow({ row }: { row: CalendarRow }) {
  const { text, dot } = stateClasses[row.state];
  return (
    <Link
      to={`/title/${row.title.id}`}
      title={`${row.title.title_ru}\n${stateLabels[row.state]}`}
      className={`bg-raised hover:bg-tag focus-visible:outline-accent block rounded-xl p-2 transition-colors focus-visible:outline-2 ${row.state === "watched" ? "opacity-60" : ""}`}
    >
      <span className="flex gap-2">
        <span className="h-11.25 w-7.5 shrink-0 overflow-hidden rounded-md">
          <Poster path={row.title.poster_path} title={row.title.title_ru} small />
        </span>
        {/* Колонка узкая: три строки названия ровно по высоте постера */}
        <span className="text-text line-clamp-3 min-w-0 self-center text-xs leading-[15px] font-bold break-words hyphens-auto">
          {row.title.title_ru}
        </span>
      </span>
      <span
        className={`mt-1.5 flex items-center gap-1.5 text-xs font-semibold tabular-nums ${text}`}
      >
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} />
        <span className="truncate">{rowCode(row)}</span>
        <span className="sr-only">, {stateLabels[row.state]}</span>
      </span>
    </Link>
  );
}

// Телефон и планшет: строка дней и серии выбранного дня
function WeekAgenda({ days, today, rows }: DaysProps) {
  const [picked, setPicked] = useState<string | null>(null);
  // Сегодня; на другой неделе — первый день, когда что-то выходит
  const selected =
    picked ?? days.find((day) => day === today) ?? days.find((day) => rows.has(day)) ?? days[0];
  const list = rows.get(selected) ?? [];

  return (
    <div className="mt-4 lg:hidden">
      <div role="group" aria-label="День недели" className="grid grid-cols-7 gap-1">
        {days.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => setPicked(day)}
            aria-pressed={day === selected}
            aria-label={`${longDate(day)}${rows.has(day) ? ", есть серии" : ""}`}
            className={`aria-pressed:bg-accent aria-pressed:text-on-accent focus-visible:outline-accent hover:bg-raised flex h-15 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl focus-visible:outline-2 ${day === today ? "text-accent" : "text-text"}`}
          >
            <span className="text-[10px] font-bold tracking-[.1em] uppercase opacity-75">
              {weekdayShort(day)}
            </span>
            <span className="font-serif text-[22px] leading-none">{dayNumber(day)}</span>
            <span
              className={`size-1.25 rounded-full ${rows.has(day) ? "bg-current" : "bg-transparent"}`}
            />
          </button>
        ))}
      </div>

      <div className="mt-3.5 min-h-18.5">
        {list.length === 0 ? (
          <p className="text-faint flex min-h-18.5 items-center justify-center text-sm">
            В этот день ничего не выходит
          </p>
        ) : (
          <ul className="space-y-2">
            {list.map((row) => (
              <li key={row.key}>
                <Link
                  to={`/title/${row.title.id}`}
                  className={`bg-raised focus-visible:outline-accent rounded-control flex items-center gap-3 p-2.5 focus-visible:outline-2 ${row.state === "watched" ? "opacity-60" : ""}`}
                >
                  <span className="h-13.5 w-9 shrink-0 overflow-hidden rounded-md">
                    <Poster path={row.title.poster_path} title={row.title.title_ru} small />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-text line-clamp-1 text-sm font-bold break-all">
                      {row.title.title_ru}
                    </span>
                    <span className="text-subtle block text-xs tabular-nums">{rowCode(row)}</span>
                  </span>
                  <StateLabel state={row.state} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function StateLabel({ state }: { state: EpisodeState }) {
  const { text, dot } = stateClasses[state];
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-[11px] font-bold ${text}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
      {stateLabels[state]}
    </span>
  );
}
