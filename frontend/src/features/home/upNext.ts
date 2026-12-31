import type { CalendarItem, UpNextItem } from "../../api/types";
import { plural, pluralWord } from "../../format";

type Episode = UpNextItem["episode"];

// «Название серии» или null: у TMDB без перевода имя часто просто «Эпизод 5» — оно ничего не добавляет
export function episodeName(episode: Episode): string | null {
  if (episode.name === null) return null;
  return /^(эпизод|серия|episode)\s*\d+$/i.test(episode.name.trim()) ? null : episode.name;
}

// Доля просмотренного в процентах, для полосы прогресса
export function watchedPercent({ entry }: UpNextItem): number {
  const total = entry.title.episodes_total;
  if (total === null || total <= 0) return 0;
  return Math.min(100, (entry.episodes_watched / total) * 100);
}

// Досматриваемый сериал ещё выходит — «осталось» врало бы: это только вышедшие серии
export function leftLabel({ entry, episodes_left: n }: UpNextItem): string {
  const { status } = entry.title;
  const verb =
    status === "ended" || status === "canceled"
      ? pluralWord(n, ["осталась", "осталось", "осталось"])
      : pluralWord(n, ["ждёт", "ждут", "ждут"]);
  return `${verb} ${plural(n, ["серия", "серии", "серий"])}`;
}

// Случайный сериал вперёд: он станет крупным блоком. Остальные — в порядке сервера
export function randomFirst(items: UpNextItem[]): UpNextItem[] {
  const i = Math.floor(Math.random() * items.length);
  return [...items.slice(i, i + 1), ...items.slice(0, i), ...items.slice(i + 1)];
}

// После «+1» сервер ставит тайтл первым, и карточки менялись бы местами под курсором.
// Оставляем прежний порядок, новые — в конец; при следующем открытии страницы он обновится.
export function keepOrder(prev: UpNextItem[], next: UpNextItem[]): UpNextItem[] {
  const place = new Map(prev.map((item, i) => [item.entry.title.id, i]));
  const placeOf = (item: UpNextItem) => place.get(item.entry.title.id) ?? prev.length;
  return [...next].sort((a, b) => placeOf(a) - placeOf(b));
}

// «На этой неделе вышли 4 новые серии, 2 ещё ждут вас»; null — сказать нечего
export function weekSummary(items: CalendarItem[]): string | null {
  const out = items.filter((item) => item.state !== "upcoming").length;
  const waiting = items.filter((item) => item.state === "aired").length;
  if (out === 0) return null;

  const verb = pluralWord(out, ["вышла", "вышли", "вышло"]);
  const text = `На этой неделе ${verb} ${plural(out, ["новая серия", "новые серии", "новых серий"])}`;
  if (waiting === 0) return `${text}, и вы всё посмотрели`;
  if (waiting === out) return `${text} из вашей библиотеки`;
  return `${text}, ${waiting} ещё ${pluralWord(waiting, ["ждёт", "ждут", "ждут"])} вас`;
}
