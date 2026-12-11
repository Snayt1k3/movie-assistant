import type { CalendarItem, EpisodeState } from "../../api/types";

// Одна строка календаря. Серии, вышедшие разом (сезон целиком), — одной строкой «S2 · E1–8».
export type CalendarRow = {
  key: string;
  title: CalendarItem["title"];
  state: EpisodeState;
  season: number;
  first: number;
  last: number;
};

export const stateLabels: Record<EpisodeState, string> = {
  aired: "Вышла",
  watched: "Просмотрена",
  upcoming: "Скоро",
};

// Классы целиком — иначе Tailwind их не увидит
export const stateClasses: Record<EpisodeState, { text: string; dot: string }> = {
  aired: { text: "text-accent", dot: "bg-accent" },
  watched: { text: "text-success", dot: "bg-success" },
  upcoming: { text: "text-faint", dot: "bg-faint" },
};

// Серии по дням: «2026-12-11» → строки
export function rowsByDay(items: CalendarItem[]): Map<string, CalendarRow[]> {
  const days = new Map<string, CalendarRow[]>();
  for (const { title, episode, state } of items) {
    if (episode.air_date === null) continue;
    const rows = days.get(episode.air_date) ?? [];
    days.set(episode.air_date, rows);

    // Сервер отдаёт серии тайтла подряд, поэтому продолжение может быть только у последней строки
    const prev = rows.at(-1);
    if (
      prev !== undefined &&
      prev.title.id === title.id &&
      prev.state === state &&
      prev.season === episode.season &&
      prev.last + 1 === episode.number
    ) {
      prev.last = episode.number;
      continue;
    }
    rows.push({
      key: String(episode.id),
      title,
      state,
      season: episode.season,
      first: episode.number,
      last: episode.number,
    });
  }
  return days;
}

// «S2 · E5», «S2 · E1–8»
export function rowCode(row: CalendarRow): string {
  const episodes = row.first === row.last ? `E${row.first}` : `E${row.first}–${row.last}`;
  return `S${row.season} · ${episodes}`;
}
