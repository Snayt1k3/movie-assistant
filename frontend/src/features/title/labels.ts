import type { LibraryStatus, TitleCategory } from "../../api/types";

export const statusLabels: Record<LibraryStatus, string> = {
  watching: "Смотрю",
  planned: "Запланировано",
  completed: "Просмотрено",
  on_hold: "Отложено",
  dropped: "Брошено",
};

// Цвет статуса (точка на чипе, сегмент статусной полосы). Классы целиком — иначе Tailwind их не увидит
export const statusDotClasses: Record<LibraryStatus, string> = {
  watching: "bg-status-watching",
  planned: "bg-status-planned",
  completed: "bg-status-completed",
  on_hold: "bg-status-on-hold",
  dropped: "bg-status-dropped",
};

export const categoryLabels: Record<TitleCategory, string> = {
  film: "Фильм",
  series: "Сериал",
  anime: "Аниме",
};

const pluralRules = new Intl.PluralRules("ru");

// 1 серия, 2 серии, 5 серий
export function episodesLabel(n: number): string {
  const rule = pluralRules.select(n);
  const word = rule === "one" ? "серия" : rule === "few" ? "серии" : "серий";
  return `${n} ${word}`;
}
