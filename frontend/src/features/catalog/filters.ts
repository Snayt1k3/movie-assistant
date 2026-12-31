import { SEARCH_MAX, SEARCH_MIN } from "../../api/titles";
import type { CatalogSort, Genre, TitleCategory } from "../../api/types";

// Фильтры живут в адресе страницы: их видно в ссылке, и «назад» их возвращает
export type Filters = {
  q: string; // "" — без поиска по названию
  category: TitleCategory | null;
  genres: Genre[]; // тайтл подходит под каждый
  country: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  ratingFrom: number | null;
  sort: CatalogSort;
};

export const noFilters: Filters = {
  q: "",
  category: null,
  genres: [],
  country: null,
  yearFrom: null,
  yearTo: null,
  ratingFrom: null,
  sort: "popular",
};

export const genreLabels: Record<Genre, string> = {
  action: "Боевик",
  adventure: "Приключения",
  animation: "Мультфильм",
  comedy: "Комедия",
  crime: "Криминал",
  detective: "Детектив",
  documentary: "Документальное",
  drama: "Драма",
  family: "Семейное",
  fantasy: "Фэнтези",
  history: "История",
  horror: "Ужасы",
  music: "Музыка",
  reality: "Реалити и шоу",
  romance: "Мелодрама",
  scifi: "Фантастика",
  soap: "Мыльная опера",
  thriller: "Триллер",
  war: "Война",
  western: "Вестерн",
};

// Порядок на странице: сначала то, что ищут чаще
export const genres: Genre[] = [
  "drama",
  "comedy",
  "action",
  "adventure",
  "scifi",
  "fantasy",
  "thriller",
  "detective",
  "crime",
  "horror",
  "romance",
  "animation",
  "family",
  "history",
  "war",
  "documentary",
  "music",
  "western",
  "reality",
  "soap",
];

export const categories: { value: TitleCategory | null; label: string }[] = [
  { value: null, label: "Все" },
  { value: "film", label: "Фильмы" },
  { value: "series", label: "Сериалы" },
  { value: "anime", label: "Аниме" },
];

export const countries: { code: string; label: string }[] = [
  { code: "RU", label: "Россия" },
  { code: "SU", label: "СССР" },
  { code: "US", label: "США" },
  { code: "GB", label: "Великобритания" },
  { code: "KR", label: "Южная Корея" },
  { code: "JP", label: "Япония" },
  { code: "CN", label: "Китай" },
  { code: "FR", label: "Франция" },
  { code: "DE", label: "Германия" },
  { code: "IT", label: "Италия" },
  { code: "ES", label: "Испания" },
  { code: "TR", label: "Турция" },
  { code: "IN", label: "Индия" },
  { code: "CA", label: "Канада" },
  { code: "AU", label: "Австралия" },
  { code: "BR", label: "Бразилия" },
  { code: "MX", label: "Мексика" },
  { code: "SE", label: "Швеция" },
  { code: "DK", label: "Дания" },
  { code: "PL", label: "Польша" },
];

export const sorts: { value: CatalogSort; label: string }[] = [
  { value: "popular", label: "Популярные" },
  { value: "newest", label: "Новые" },
  { value: "rating", label: "Лучшие" },
];

export const ratings = [9, 8, 7, 6, 5];

const FIRST_YEAR = 1900;

// От будущего года (анонсы) к старым
export const years: number[] = Array.from(
  { length: new Date().getFullYear() + 2 - FIRST_YEAR },
  (_, i) => new Date().getFullYear() + 1 - i,
);

// В адресе может быть что угодно: незнакомое пропускаем
export function parseFilters(params: URLSearchParams): Filters {
  const q = (params.get("q") ?? "").trim().slice(0, SEARCH_MAX);
  const yearFrom = oneOf(years, Number(params.get("year_from")));
  const yearTo = oneOf(years, Number(params.get("year_to")));
  const wanted = params.getAll("genre");
  return {
    q: q.length >= SEARCH_MIN ? q : "",
    category: categories.find(({ value }) => value === params.get("category"))?.value ?? null,
    genres: genres.filter((genre) => wanted.includes(genre)),
    country: countries.find(({ code }) => code === params.get("country"))?.code ?? null,
    ...orderedYears(yearFrom, yearTo),
    ratingFrom: oneOf(ratings, Number(params.get("rating_from"))),
    sort: parseSort(params.get("sort")),
  };
}

// Параметры называются так же, как у сервера: строка годится и для адреса, и для запроса
export function catalogQuery(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);
  if (filters.category !== null) params.set("category", filters.category);
  for (const genre of filters.genres) params.append("genre", genre);
  if (filters.country !== null) params.set("country", filters.country);
  if (filters.yearFrom !== null) params.set("year_from", String(filters.yearFrom));
  if (filters.yearTo !== null) params.set("year_to", String(filters.yearTo));
  if (filters.ratingFrom !== null) params.set("rating_from", String(filters.ratingFrom));
  if (filters.sort !== "popular") params.set("sort", filters.sort);
  return params.toString();
}

// Выбрали «с 2020 по 2010» — меняем местами, а не показываем ошибку
export function orderedYears(
  from: number | null,
  to: number | null,
): Pick<Filters, "yearFrom" | "yearTo"> {
  return from !== null && to !== null && from > to
    ? { yearFrom: to, yearTo: from }
    : { yearFrom: from, yearTo: to };
}

// Сколько выбрано в списках под кнопкой «Фильтры»; годы считаются за один
export function hiddenCount(filters: Filters): number {
  const chosen = [
    filters.yearFrom !== null || filters.yearTo !== null,
    filters.country !== null,
    filters.ratingFrom !== null,
  ];
  return chosen.filter(Boolean).length;
}

export function parseSort(value: string | null): CatalogSort {
  return sorts.find((sort) => sort.value === value)?.value ?? "popular";
}

function oneOf(allowed: number[], value: number): number | null {
  return allowed.includes(value) ? value : null;
}
