import type { LibraryCounts, LibraryFilter } from "../../api/library";
import type { LibraryItem, LibraryStatus } from "../../api/types";

export const statusLabels: Record<LibraryStatus, string> = {
  watching: "Смотрю",
  planned: "Запланировано",
  completed: "Просмотрено",
  on_hold: "Отложено",
  dropped: "Брошено",
};

export type Tab = LibraryStatus | "favorite" | "all";

export const tabLabels: Record<Tab, string> = {
  ...statusLabels,
  favorite: "Избранное",
  all: "Все",
};

// Порядок на странице
export const statuses: LibraryStatus[] = ["watching", "planned", "completed", "on_hold", "dropped"];

export const tabs: Tab[] = [...statuses, "favorite", "all"];

export const emptyTexts: Record<Tab, string> = {
  watching: "Сейчас вы ничего не смотрите.",
  planned: "Вы пока ничего не запланировали.",
  completed: "Здесь появится то, что вы досмотрели.",
  on_hold: "Отложенного нет.",
  dropped: "Вы ничего не бросили.",
  favorite: "В избранном пока пусто.",
  all: "В библиотеке пока пусто.",
};

// Вкладка хранится в адресе: /library?tab=planned. Нет параметра или он незнакомый → «Смотрю».
export function parseTab(value: string | null): Tab {
  return tabs.find((tab) => tab === value) ?? "watching";
}

export function tabFilter(tab: Tab): LibraryFilter {
  if (tab === "all") return {};
  if (tab === "favorite") return { favorite: true };
  return { status: tab };
}

export function inTab(item: LibraryItem, tab: Tab): boolean {
  if (tab === "all") return true;
  if (tab === "favorite") return item.is_favorite;
  return item.status === tab;
}

export function tabCount(tab: Tab, counts: LibraryCounts): number {
  if (tab === "all") return Object.values(counts.byStatus).reduce((sum, n) => sum + n, 0);
  if (tab === "favorite") return counts.favorites;
  return counts.byStatus[tab] ?? 0;
}
