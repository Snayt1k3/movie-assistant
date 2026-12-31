import type { FeedItem } from "../../api/types";
import type { EventItem } from "./groups";
import { plural } from "../../format";

type Watched = Extract<FeedItem, { kind: "watched_episode" }>;

// «S2 · E5», «S2 · E1–5», «S1 · E8 – S2 · E3»
export function episodeRange({ first, last }: Watched): string {
  const from = `S${first.season} · E${first.number}`;
  if (first.season !== last.season) return `${from} – S${last.season} · E${last.number}`;
  return first.number === last.number ? from : `${from}–${last.number}`;
}

// Что делает человек. Настоящее время: пол мы не знаем, а «оценил(а)» читать неприятно
export function actionText(item: EventItem): string {
  switch (item.kind) {
    case "watched_episode":
      return "смотрит";
    case "completed":
      return item.title.type === "movie" ? "смотрит фильм" : "досматривает";
    case "rated":
      return "ставит оценку";
    case "planned":
      return item.total === 1
        ? "планирует посмотреть"
        : `планирует посмотреть ${plural(item.total, ["тайтл", "тайтла", "тайтлов"])}`;
    default: {
      const _exhaustive: never = item;
      return _exhaustive;
    }
  }
}

// Подпись под постером, когда действий несколько
export function shortAction(item: EventItem): string {
  switch (item.kind) {
    case "watched_episode":
      return episodeRange(item);
    case "completed":
      return "Просмотрено";
    case "rated":
      return "Оценка";
    case "planned":
      return "В планах";
    default: {
      const _exhaustive: never = item;
      return _exhaustive;
    }
  }
}
