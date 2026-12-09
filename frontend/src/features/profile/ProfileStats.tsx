import type { ProfileStats as Stats } from "../../api/types";
import { formatNumber, plural, pluralWord } from "../../format";
import { statuses } from "../library/tabs";
import { statusDotClasses, statusLabels } from "../title/labels";
import { libraryTotal } from "./tabs";

type Props = { stats: Stats };

type Tile = {
  label: string;
  value: string | null; // null — нечего показать, рисуем «—»
  unit?: string;
  sub: string;
};

const ratingFormat = new Intl.NumberFormat("ru", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Десктоп: одна карточка, пять колонок и полоса статусов под ними.
// Телефон: плитки 2 ряда с прокруткой вбок, полоса — отдельной карточкой.
export function ProfileStats({ stats }: Props) {
  const total = libraryTotal(stats);
  const completed = stats.library.completed ?? 0;

  const tiles: Tile[] = [
    { label: "Серий", value: formatNumber(stats.episodes_watched), sub: "отмечено эпизодов" },
    {
      label: "Просмотрено",
      value: formatNumber(completed),
      sub: `из ${formatNumber(total)} в библиотеке`,
    },
    {
      label: "Средняя оценка",
      value: stats.avg_rating === null ? null : ratingFormat.format(stats.avg_rating),
      unit: "/ 10",
      sub:
        stats.avg_rating === null
          ? "пока нет оценок"
          : `по ${plural(stats.rated, ["оценке", "оценкам", "оценкам"])}`,
    },
    { label: "Рецензии", value: formatNumber(stats.reviews), sub: "написано" },
    { label: "Коллекции", value: formatNumber(stats.collections), sub: "собрано" },
  ];

  return (
    <section
      aria-label="Статистика"
      className="md:bg-surface md:rounded-card md:px-10 md:pt-9 md:pb-8 md:ring-1 md:ring-white/6 md:ring-inset"
    >
      <dl className="-mx-5 grid [scrollbar-width:none] auto-cols-[150px] grid-flow-col grid-rows-[repeat(2,108px)] gap-2.5 overflow-x-auto px-5 sm:-mx-14 sm:px-14 md:mx-0 md:grid-flow-row md:grid-cols-5 md:grid-rows-1 md:gap-0 md:overflow-visible md:px-0">
        {tiles.map((tile, i) => (
          <div
            key={tile.label}
            className={`bg-surface rounded-tile flex flex-col justify-between p-4 ring-1 ring-white/6 ring-inset md:justify-start md:gap-3 md:rounded-none md:bg-transparent md:px-7 md:py-0 md:ring-0 ${i > 0 ? "md:border-line md:border-l" : "md:pl-0"}`}
          >
            <dt className="text-subtle text-[11px] font-semibold tracking-[.14em] uppercase md:text-xs md:tracking-[.16em]">
              {tile.label}
            </dt>
            <dd className="flex items-baseline gap-1 md:gap-1.5">
              <span
                className={
                  tile.value === null
                    ? "text-faint font-serif text-[44px] leading-[.9] md:text-[64px]"
                    : "text-text font-serif text-[44px] leading-[.9] md:text-[64px]"
                }
              >
                {tile.value ?? "—"}
              </span>
              {tile.unit !== undefined && tile.value !== null && (
                <span className="text-faint text-xs font-semibold md:text-[15px]">{tile.unit}</span>
              )}
            </dd>
            <dd className="text-subtle hidden text-[13px] md:block">{tile.sub}</dd>
          </div>
        ))}
      </dl>

      <div className="md:border-line bg-surface rounded-tile mt-3 flex flex-col gap-3.5 p-4.5 ring-1 ring-white/6 ring-inset md:mt-8 md:gap-4 md:rounded-none md:border-t md:bg-transparent md:p-0 md:pt-8 md:ring-0">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-subtle text-[11px] font-semibold tracking-[.14em] uppercase md:text-xs md:tracking-[.16em]">
            Библиотека по статусам
          </h2>
          <span className="text-muted text-[13px] md:text-sm">
            {total === 0 ? (
              "пока пусто"
            ) : (
              <>
                <b className="text-text">{formatNumber(total)}</b>{" "}
                {pluralWord(total, ["тайтл", "тайтла", "тайтлов"])}
              </>
            )}
          </span>
        </div>
        <StatusBar stats={stats} total={total} />
        <ul className="flex flex-wrap gap-x-4 gap-y-2 md:gap-x-7">
          {statuses.map((status) => (
            <li
              key={status}
              className="text-muted inline-flex items-center gap-1.5 text-[13px] md:gap-2 md:text-sm"
            >
              <span
                aria-hidden="true"
                className={`size-1.75 rounded-full md:size-2 ${statusDotClasses[status]}`}
              />
              {statusLabels[status]}
              <b className="text-text tabular-nums">{formatNumber(stats.library[status] ?? 0)}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Полоса из отрезков по статусам. Отрезок не уже 6px, чтобы маленький статус не исчезал.
// Цифры те же, что в подписи под полосой, поэтому для скринридера полоса скрыта.
function StatusBar({ stats, total }: { stats: Stats; total: number }) {
  if (total === 0) {
    return (
      <div
        aria-hidden="true"
        className="h-2.5 rounded-full bg-[repeating-linear-gradient(135deg,var(--color-tag)_0_6px,transparent_6px_10px)] md:h-3"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="flex h-2.5 gap-0.5 overflow-hidden rounded-full md:h-3 md:gap-0.75"
    >
      {statuses.map((status) => {
        const count = stats.library[status] ?? 0;
        if (count === 0) return null;
        return (
          <div
            key={status}
            className={`min-w-1.5 ${statusDotClasses[status]}`}
            style={{ flex: `${count} 1 0` }}
          />
        );
      })}
    </div>
  );
}
