import type { FollowList } from "../../api/people";

export const followLists: FollowList[] = ["followers", "following"];

export const followsLabels: Record<FollowList, string> = {
  followers: "Подписчики",
  following: "Подписки",
};

// Адрес: /u/alina?people=followers. Без параметра окно закрыто
export function parseFollowList(value: string | null): FollowList | null {
  return followLists.find((list) => list === value) ?? null;
}

// Ссылка на той же странице; вкладка профиля и сортировка остаются в адресе
export function followsHref(current: URLSearchParams, list: FollowList | null): string {
  const params = new URLSearchParams(current);
  if (list === null) params.delete("people");
  else params.set("people", list);
  return `?${params}`;
}
