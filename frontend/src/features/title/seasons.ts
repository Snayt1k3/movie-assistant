import type { Season, SeasonEpisode } from "../../api/types";

// Больше серий сразу не показываем: в сезоне ежедневного шоу их бывает несколько тысяч
const CHUNK = 50;

// Сезон, на котором остановились: первый, где есть что отметить. Всё просмотрено — последний вышедший
export function currentSeason(seasons: Season[]): number | null {
  const current =
    seasons.find((s) => s.watched < s.aired) ??
    seasons.findLast((s) => s.aired > 0) ??
    seasons.at(0);
  return current?.season ?? null;
}

// Номер части, на которой остановились
export function currentChunk(episodes: SeasonEpisode[]): number {
  const next = episodes.findIndex((e) => e.state === "aired");
  const index = next === -1 ? episodes.findLastIndex((e) => e.state === "watched") : next;
  return Math.floor(Math.max(index, 0) / CHUNK);
}

export function chunkCount(episodes: SeasonEpisode[]): number {
  return Math.ceil(episodes.length / CHUNK);
}

export function chunkOf(episodes: SeasonEpisode[], chunk: number): SeasonEpisode[] {
  return episodes.slice(chunk * CHUNK, (chunk + 1) * CHUNK);
}

// «1–50». Номера самих серий: в некоторых сезонах счёт продолжает предыдущий
export function chunkLabel(episodes: SeasonEpisode[], chunk: number): string {
  const items = chunkOf(episodes, chunk);
  const first = items.at(0)?.episode.number;
  const last = items.at(-1)?.episode.number;
  return first === last ? String(first) : `${first}–${last}`;
}

// Сколько отметок снимет нажатие на эту серию: она сама, следующие и все сезоны после
export function watchedFrom(
  seasons: Season[],
  episodes: SeasonEpisode[],
  from: SeasonEpisode["episode"],
): number {
  const here = episodes.filter((e) => e.state === "watched" && e.episode.number >= from.number);
  return seasons
    .filter((s) => s.season > from.season)
    .reduce((sum, s) => sum + s.watched, here.length);
}

// TMDB подставляет «Эпизод 5», когда названия нет
export function episodeName(episode: SeasonEpisode["episode"]): string {
  const { name, number } = episode;
  return name === null || /^Эпизод \d+$/.test(name) ? `Серия ${number}` : name;
}

const dateFormat = new Intl.DateTimeFormat("ru", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC", // дата без времени: в своём поясе она могла бы съехать на день
});

// «8 марта 2009»
export function airDate(iso: string): string {
  return dateFormat.format(new Date(iso)).replace(/\sг\.$/, "");
}
