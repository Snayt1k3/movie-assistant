import { Link, useSearchParams } from "react-router";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { FeedFilters } from "./FeedFilters";
import { FeedList } from "./FeedList";
import { feedQuery, parseFilters } from "./filters";
import type { Filters } from "./filters";

export function FeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);

  // replace: «назад» уводит со страницы, а не перебирает фильтры
  function change(next: Filters) {
    setSearchParams(feedQuery(next), { replace: true });
  }

  return (
    // min-h-dvh: короткий список не должен укорачивать страницу и сбивать прокрутку
    <main className="min-h-dvh max-w-180 pt-6 pb-16 md:pt-11">
      <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
        <h1 className="text-text font-serif text-[40px] leading-none md:text-[56px]">Лента</h1>
        <Link
          to="/people"
          className="text-accent hover:text-accent-hover focus-visible:outline-accent rounded-sm py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Найти людей
        </Link>
      </div>
      <FeedFilters filters={filters} onChange={change} />
      <div className="mt-6">
        <FeedList
          query={feedQuery(filters)}
          empty={<EmptyFeed filters={filters} onChange={change} />}
        />
      </div>
    </main>
  );
}

type EmptyProps = { filters: Filters; onChange: (filters: Filters) => void };

function EmptyFeed({ filters, onChange }: EmptyProps) {
  const { following, kind } = filters;
  return (
    <div className="bg-surface rounded-card flex flex-col items-start gap-3 p-6 ring-1 ring-white/6 ring-inset md:p-8">
      <h2 className="text-text font-serif text-[28px] leading-tight">Пока тихо</h2>
      <p className="max-w-120 text-sm leading-relaxed">{emptyText(filters)}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {kind !== null ? (
          <Button
            type="button"
            fullWidth={false}
            onClick={() => onChange({ following, kind: null })}
          >
            Показать всё
          </Button>
        ) : (
          <ButtonLink to="/people">Найти людей</ButtonLink>
        )}
        {following && (
          <Button
            type="button"
            variant="ghost"
            fullWidth={false}
            onClick={() => onChange({ following: false, kind })}
          >
            Смотреть всех
          </Button>
        )}
      </div>
    </div>
  );
}

function emptyText({ following, kind }: Filters): string {
  if (kind !== null) return "Таких событий ещё не было.";
  return following
    ? "Здесь появятся просмотры, оценки и рецензии людей, на которых вы подписаны. Найдите друзей по имени или @имени."
    : "Здесь появятся просмотры, оценки и рецензии других людей.";
}
