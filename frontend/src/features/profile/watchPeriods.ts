import type { WatchBucket, WatchPeriod, WatchStats } from "../../api/types";
import { formatNumber, plural } from "../../format";
import { dayNumber, longDate, monthAndYear, monthShort, weekdayShort } from "../../dates";

export const periods: WatchPeriod[] = ["week", "month", "year"];

export const periodLabels: Record<WatchPeriod, string> = {
  week: "Неделя",
  month: "Месяц",
  year: "Год",
};

export const periodTexts: Record<WatchPeriod, string> = {
  week: "за последние 7 дней",
  month: "за последние 30 дней",
  year: "за последние 12 месяцев",
};

// «45 мин», «2 ч», «2 ч 10 мин»; от 100 часов минуты уже не важны
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} мин`;
  if (rest === 0 || hours >= 100) return `${formatNumber(hours)} ч`;
  return `${formatNumber(hours)} ч ${rest} мин`;
}

// «5 серий, 1 фильм»
export function watchedLabel({ episodes, movies }: WatchBucket): string {
  const parts: string[] = [];
  if (episodes > 0) parts.push(plural(episodes, ["серия", "серии", "серий"]));
  if (movies > 0) parts.push(plural(movies, ["фильм", "фильма", "фильмов"]));
  return parts.length > 0 ? parts.join(", ") : "ничего не отмечено";
}

// «Среда, 9 декабря» или «Декабрь 2026»
export function bucketName(period: WatchPeriod, date: string): string {
  return period === "year" ? monthAndYear(date) : longDate(date);
}

// Подпись под столбиком. За месяц — под каждым пятым, считая от сегодня: иначе не поместятся
export function bucketTick({ period, buckets }: WatchStats, i: number): string | null {
  const { date } = buckets[i];
  switch (period) {
    case "week":
      return weekdayShort(date);
    case "month":
      return (buckets.length - 1 - i) % 5 === 0 ? String(dayNumber(date)) : null;
    case "year":
      return monthShort(date);
    default: {
      const _exhaustive: never = period;
      return _exhaustive;
    }
  }
}

// Только целые часы и минуты до часа: «1 ч 30 мин» сбоку не помещается
const STEPS_MIN = [5, 20, 60, 120, 180, 300, 600, 1200, 3000];

// Линии сетки в минутах, снизу вверх: не больше трёх, последняя — верх графика
export function gridLines(buckets: WatchBucket[]): number[] {
  const max = Math.max(...buckets.map((b) => b.minutes), 1);
  const step = STEPS_MIN.find((s) => max <= s * 3) ?? Math.ceil(max / 3 / 6000) * 6000;
  return Array.from({ length: Math.ceil(max / step) }, (_, i) => step * (i + 1));
}
