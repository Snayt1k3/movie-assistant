import { Link, useSearchParams } from "react-router";
import type { User } from "../../api/types";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { FeedFilters } from "./FeedFilters";
import { FeedList } from "./FeedList";
import { feedQuery, parseFilters } from "./filters";
import type { Filters } from "./filters";

type Props = { user: User };

export function FeedPage({ user }: Props) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);

  // replace: «назад» уводит со страницы, а не перебирает фильтры
  function change(next: Filters) {
    setSearchParams(feedQuery(next), { replace: true });
  }

  return (
    // min-h-dvh: короткий список не должен укорачивать страницу и сбивать прокрутку
    <main className="min-h-dvh pt-6 pb-16 md:pt-11">
      <div className="mb-6 flex items-end justify-between gap-4 md:mb-10">
        <h1 className="text-text font-serif text-[40px] leading-none md:text-[56px]">Лента</h1>
        {/* На широком экране ширина как у столбца фильтров под кнопкой */}
        <Link
          to="/people"
          className="rounded-control bg-sunken text-text hover:bg-line focus-visible:outline-accent inline-flex h-11 shrink-0 items-center justify-center gap-2 px-4 text-sm font-bold ring-1 ring-white/14 transition-colors ring-inset focus-visible:outline-2 focus-visible:outline-offset-3 lg:w-55"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-accent size-4.5"
            aria-hidden="true"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M19 8v6M22 11h-6" />
            <circle cx="9" cy="7" r="4" />
          </svg>
          Найти людей
        </Link>
      </div>
      {/* На широком экране фильтры справа и не уезжают при прокрутке, на узком — строкой сверху */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_13.75rem] lg:gap-16">
        <aside className="min-w-0 lg:order-last">
          <div className="lg:sticky lg:top-27">
            <FeedFilters filters={filters} onChange={change} />
          </div>
        </aside>
        <div className="min-w-0">
          <FeedList
            query={feedQuery(filters)}
            empty={<EmptyFeed filters={filters} onChange={change} />}
            timeZone={user.timezone}
          />
        </div>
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
