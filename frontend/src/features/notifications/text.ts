import type { Notification } from "../../api/types";

// «Новая серия S2 · E5», «Новые серии S2 · E1–8», «Премьера 2-го сезона», «Премьера фильма»
export function notificationText(item: Notification): string {
  switch (item.kind) {
    case "episode_release":
      return item.first_episode === item.last_episode
        ? `Новая серия S${item.season} · E${item.first_episode}`
        : `Новые серии S${item.season} · E${item.first_episode}–${item.last_episode}`;
    case "season_premiere":
      return item.season === 1 ? "Премьера сериала" : `Премьера ${item.season}-го сезона`;
    case "movie_release":
      return "Премьера фильма";
    default: {
      const _exhaustive: never = item.kind;
      return _exhaustive;
    }
  }
}
