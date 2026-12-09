import type { LibraryCounts } from "../../api/library";
import type { LibraryStatus, ProfileStats } from "../../api/types";
import type { Tab } from "../library/tabs";
import { statuses } from "../library/tabs";

export type ProfileTab = "library" | "favorites" | "reviews" | "collections";

export const profileTabs: ProfileTab[] = ["library", "favorites", "reviews", "collections"];

export const profileTabLabels: Record<ProfileTab, string> = {
  library: "Библиотека",
  favorites: "Избранное",
  reviews: "Рецензии",
  collections: "Коллекции",
};

// Адрес: /u/alina?tab=favorites, /u/alina?status=watching. Без параметров — вся библиотека.
export function parseProfileTab(value: string | null): ProfileTab {
  return profileTabs.find((tab) => tab === value) ?? "library";
}

// Фильтр-чип внутри «Библиотеки»: все или один статус
export function parseStatus(value: string | null): LibraryStatus | null {
  return statuses.find((status) => status === value) ?? null;
}

// Чипы профиля: «Все» первым, как в макете
export const chipTabs: Tab[] = ["all", ...statuses];

export function chipHref(pathname: string, tab: Tab): string {
  return tab === "all" ? pathname : `${pathname}?status=${tab}`;
}

export function libraryCounts(stats: ProfileStats): LibraryCounts {
  return { byStatus: stats.library, favorites: stats.favorites };
}

export function libraryTotal(stats: ProfileStats): number {
  return Object.values(stats.library).reduce((sum, n) => sum + n, 0);
}

export function profileTabCount(tab: ProfileTab, stats: ProfileStats): number {
  switch (tab) {
    case "library":
      return libraryTotal(stats);
    case "favorites":
      return stats.favorites;
    case "reviews":
      return stats.reviews;
    case "collections":
      return stats.collections;
    default: {
      const _exhaustive: never = tab;
      return _exhaustive;
    }
  }
}

// Имя для фраз «Михаил смотрит»: первое слово отображаемого имени
export function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] ?? displayName;
}
