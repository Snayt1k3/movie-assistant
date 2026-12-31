import { useSearchParams } from "react-router";
import type { LibrarySort } from "../../api/types";

export const sorts: { value: LibrarySort; label: string }[] = [
  { value: "updated", label: "По обновлению" },
  { value: "rating", label: "По оценке" },
  { value: "title", label: "По названию" },
  { value: "year", label: "По году" },
];

export function parseSort(value: string | null): LibrarySort {
  return sorts.find((sort) => sort.value === value)?.value ?? "updated";
}

// Сортировка живёт в адресе (?sort=rating), остальные параметры не трогает
export function useLibrarySort(): [LibrarySort, (sort: LibrarySort) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = parseSort(searchParams.get("sort"));

  function setSort(next: LibrarySort) {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === "updated") params.delete("sort");
        else params.set("sort", next);
        return params;
      },
      { replace: true },
    );
  }

  return [sort, setSort];
}

// Адрес с параметрами; пустые и сортировка по умолчанию в него не попадают
export function withSort(
  pathname: string,
  params: Record<string, string>,
  sort: LibrarySort,
): string {
  const query = new URLSearchParams(params);
  if (sort !== "updated") query.set("sort", sort);
  return query.size === 0 ? pathname : `${pathname}?${query}`;
}
