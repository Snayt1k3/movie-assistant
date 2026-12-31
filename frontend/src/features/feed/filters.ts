import type { FeedKind } from "../../api/types";

// Фильтры живут в адресе страницы, параметры называются так же, как у сервера
export type Filters = {
  following: boolean; // только те, на кого подписан
  kind: FeedKind | null; // null — всё
};

export const audiences: { value: boolean; label: string }[] = [
  { value: false, label: "Все" },
  { value: true, label: "Подписки" },
];

export const kinds: { value: FeedKind | null; label: string }[] = [
  { value: null, label: "Всё" },
  { value: "watched", label: "Просмотры" },
  { value: "rated", label: "Оценки" },
  { value: "reviewed", label: "Рецензии" },
  { value: "planned", label: "Планы" },
];

export function parseFilters(params: URLSearchParams): Filters {
  return {
    following: params.get("following") === "true",
    kind: kinds.find(({ value }) => value === params.get("kind"))?.value ?? null,
  };
}

export function feedQuery({ following, kind }: Filters): string {
  const params = new URLSearchParams();
  if (following) params.set("following", "true");
  if (kind !== null) params.set("kind", kind);
  return params.toString();
}
