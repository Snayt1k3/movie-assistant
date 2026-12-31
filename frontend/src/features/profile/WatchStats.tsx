import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";
import { getWatchStats } from "../../api/profile";
import type { WatchPeriod, WatchStats as Stats } from "../../api/types";
import { formatNumber } from "../../format";
import {
  bucketName,
  bucketTick,
  formatDuration,
  gridLines,
  periodLabels,
  periods,
  periodTexts,
  watchedLabel,
} from "./watchPeriods";

type Loaded = { period: WatchPeriod; stats: Stats | null }; // stats: null — загрузить не удалось

type Props = { version: number }; // растёт при изменениях библиотеки: пора перечитать

// Сколько просмотрено за неделю, месяц или год
export function WatchStats({ version }: Props) {
  const [period, setPeriod] = useState<WatchPeriod>("month");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getWatchStats(period).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") console.error(r.message);
      setLoaded({ period, stats: r.kind === "ok" ? r.data : null });
    });
    return () => {
      cancelled = true;
    };
  }, [period, version, attempt]);

  // Пока грузится другой период, остаётся прежний
  const stale = loaded !== null && loaded.period !== period;

  return (
    <section
      aria-labelledby="stats-heading"
      className="bg-surface rounded-card mt-9 p-4.5 ring-1 ring-white/6 ring-inset md:mt-14 lg:p-7"
    >
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-3">
        <h2 id="stats-heading" className="text-text text-xl font-extrabold md:text-2xl">
          Статистика просмотра
        </h2>
        <span className="text-subtle hidden text-sm md:inline">{periodTexts[period]}</span>
        <div className="flex-1" />
        <div
          role="group"
          aria-label="Период"
          className="bg-bg/45 flex w-full gap-1 rounded-xl p-1 ring-1 ring-white/8 ring-inset sm:w-auto"
        >
          {periods.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === period}
              onClick={() => setPeriod(p)}
              className="text-subtle hover:text-text aria-pressed:bg-line aria-pressed:text-text focus-visible:outline-accent h-10 flex-1 cursor-pointer rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 aria-pressed:font-bold sm:h-8 sm:flex-none"
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {loaded === null ? (
        <div role="status" className="mt-6 min-h-60">
          <span className="sr-only">Загрузка статистики</span>
        </div>
      ) : loaded.stats === null ? (
        <div role="alert" className="mt-6 flex min-h-60 flex-col items-start justify-center gap-2">
          <p>Не удалось загрузить статистику.</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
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
          <StatsView key={loaded.period} stats={loaded.stats} />
        </div>
      )}
    </section>
  );
}

function StatsView({ stats }: { stats: Stats }) {
  const { total } = stats;
  const empty = total.episodes === 0 && total.movies === 0;

  return (
    <div className="mt-5 grid gap-6 lg:mt-7 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 lg:content-between">
        <div className="col-span-2">
          <dt className="text-subtle text-[11px] font-semibold tracking-[.14em] uppercase">
            Время
          </dt>
          <dd className="mt-2">
            <Duration minutes={total.minutes} />
          </dd>
        </div>
        <Count label="Серии" value={total.episodes} />
        <Count label="Фильмы" value={total.movies} />
      </dl>
      {empty ? (
        <p className="rounded-control text-subtle flex min-h-58 items-center justify-center px-6 text-center text-sm ring-1 ring-white/6 ring-inset">
          Здесь появится график, когда вы отметите серию или фильм
        </p>
      ) : (
        <Chart stats={stats} />
      )}
    </div>
  );
}

// «52 ч 7 мин» крупно: числа большие, единицы маленькие
function Duration({ minutes }: { minutes: number }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5">
      {formatDuration(minutes)
        .split(" ")
        .map((part, i) => (
          <span
            key={i}
            className={
              i % 2 === 0
                ? "text-text font-serif text-[56px] leading-[.9] lg:text-[64px]"
                : "text-faint mr-1.5 text-[15px] font-semibold"
            }
          >
            {part}
          </span>
        ))}
    </span>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="border-line border-t pt-4">
      <dt className="text-subtle text-[11px] font-semibold tracking-[.14em] uppercase">{label}</dt>
      <dd className="text-text mt-1.5 font-serif text-4xl leading-none">{formatNumber(value)}</dd>
    </div>
  );
}

// Время по дням или месяцам. Подробности выбранного столбика — строкой над графиком:
// всплывающую подсказку на телефоне закрывал бы палец.
function Chart({ stats }: { stats: Stats }) {
  const { period, buckets } = stats;
  const [active, setActive] = useState<number | null>(null);
  const lines = gridLines(buckets);
  const top = lines[lines.length - 1];
  const picked = active === null ? null : buckets[active];

  function handleKeyDown(e: KeyboardEvent) {
    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const last = buckets.length - 1;
    // Без выбора обе стрелки начинают с последнего столбика
    setActive((i) => (i === null ? last : Math.min(last, Math.max(0, i + step))));
  }

  return (
    <div className="relative min-w-0">
      <p className="text-subtle flex min-h-5 flex-wrap justify-between gap-x-4 text-[13px]">
        {picked === null ? (
          period === "year" ? (
            "Время по месяцам"
          ) : (
            "Время по дням"
          )
        ) : (
          <>
            <span className="text-text font-bold">{bucketName(period, picked.date)}</span>
            <span className="tabular-nums">
              {picked.minutes > 0 && `${formatDuration(picked.minutes)} · `}
              {watchedLabel(picked)}
            </span>
          </>
        )}
      </p>

      <div
        role="group"
        tabIndex={0}
        aria-label="График просмотра. Стрелки влево и вправо выбирают столбик"
        onKeyDown={handleKeyDown}
        onBlur={() => setActive(null)}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setActive(null); // палец убрали — выбор остаётся
        }}
        className="focus-visible:outline-accent relative mt-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <div aria-hidden="true" className="relative h-44 pr-12">
          {lines.map((line) => (
            <div
              key={line}
              className="border-line absolute inset-x-0 border-t border-dashed"
              style={{ bottom: `${(line / top) * 100}%` }}
            >
              <span className="text-faint absolute top-1 right-0 text-[11px] tabular-nums">
                {formatDuration(line)}
              </span>
            </div>
          ))}
          <div className="border-line absolute inset-x-0 bottom-0 border-t" />
          <div className="relative flex h-full">
            {buckets.map((bucket, i) => (
              // Наводить можно на всю высоту колонки, а не только на столбик
              <div
                key={bucket.date}
                onPointerEnter={() => setActive(i)}
                className="flex min-w-0 flex-1 items-end justify-center"
              >
                <div
                  className={`w-4/5 max-w-6 rounded-t-sm transition-colors ${active === null || active === i ? "bg-accent" : "bg-accent/40"}`}
                  style={{
                    height: `${(bucket.minutes / top) * 100}%`,
                    minHeight: bucket.minutes > 0 ? 2 : 0,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="mt-2 flex pr-12">
          {buckets.map((bucket, i) => (
            // Подпись шире колонки — не обрезаем, соседние подписи далеко
            <span
              key={bucket.date}
              className={`flex min-w-0 flex-1 justify-center text-[11px] whitespace-nowrap tabular-nums ${active === i ? "text-text" : "text-faint"}`}
            >
              {/* На телефоне 12 месяцев не помещаются — подписываем через один */}
              <span
                className={
                  period === "year" && (buckets.length - 1 - i) % 2 === 1
                    ? "max-sm:hidden"
                    : undefined
                }
              >
                {bucketTick(stats, i)}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* То же самое для скринридера. Обёртка: сама таблица до 1px не сжимается и удлиняла бы страницу */}
      <div className="sr-only">
        <table>
          <caption>Просмотрено {periodTexts[period]}</caption>
          <tbody>
            {buckets
              .filter((b) => b.episodes > 0 || b.movies > 0)
              .map((b) => (
                <tr key={b.date}>
                  <th scope="row">{bucketName(period, b.date)}</th>
                  <td>{formatDuration(b.minutes)}</td>
                  <td>{watchedLabel(b)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
