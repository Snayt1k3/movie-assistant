import type { EntryResult } from "../../api/library";
import type { LibraryItem } from "../../api/types";
import { statusLabels } from "../title/labels";

// Сообщение после «+1 серия»; before — запись до нажатия
export function nextEpisodeNotice(before: LibraryItem, r: EntryResult): string {
  const name = `«${before.title.title_ru}»`;
  switch (r.kind) {
    case "ok":
      return r.item.status === before.status
        ? `${name}: отмечено серий — ${r.item.episodes_watched}`
        : `${name} теперь в разделе «${statusLabels[r.item.status]}»`;
    case "no_episode":
      return `${name}: новых серий пока нет`;
    case "error":
      return `Не удалось отметить серию ${name}. Попробуйте ещё раз.`;
    default: {
      const _exhaustive: never = r;
      return _exhaustive;
    }
  }
}
