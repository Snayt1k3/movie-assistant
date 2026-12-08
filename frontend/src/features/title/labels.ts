import type { TitleCategory } from "../../api/types";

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
