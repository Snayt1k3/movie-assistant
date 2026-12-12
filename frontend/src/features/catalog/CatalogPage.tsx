import { useSearchParams } from "react-router";
import { CatalogFilters } from "./CatalogFilters";
import { CatalogGrid } from "./CatalogGrid";
import { catalogQuery, parseFilters } from "./filters";

// Поиск по всему каталогу. Фильтры — в адресе, страница их только показывает
export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);

  return (
    // min-h-dvh: короткий список не должен укорачивать страницу и сбивать прокрутку
    <main className="min-h-dvh pt-6 pb-16">
      <h1 className="text-text mb-6 font-serif text-4xl">Каталог</h1>
      <CatalogFilters
        filters={filters}
        // replace: «назад» уводит со страницы, а не перебирает каждый выбранный жанр
        onChange={(next) => setSearchParams(catalogQuery(next), { replace: true })}
      />
      <div className="mt-8">
        <CatalogGrid query={catalogQuery(filters)} />
      </div>
    </main>
  );
}
