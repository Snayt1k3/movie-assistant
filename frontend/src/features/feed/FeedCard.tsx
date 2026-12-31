import { Link } from "react-router";
import type { ReactNode } from "react";
import type { FeedItem, UserShort } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { profilePath } from "../profile/paths";
import { ReviewCard } from "../review/ReviewCard";
import { Poster } from "../title/Poster";
import { PosterCard } from "../title/PosterCard";
import { categoryLabels } from "../title/labels";
import type { Block, EventItem } from "./groups";
import { actionText, shortAction } from "./text";

type Title = Extract<FeedItem, { kind: "rated" }>["title"];
type Entry = { key: string; title: Title; action: string; rating: number | null };

type Props = {
  block: Block;
  time: string; // когда было последнее действие
};

export function FeedCard({ block, time }: Props) {
  if (block.kind === "review") {
    const { item } = block;
    return (
      <Row actor={item.actor} action="пишет рецензию" time={time}>
        <ReviewCard review={item.review} heading="still" stillPath={item.backdrop_path} />
      </Row>
    );
  }

  const { items } = block;
  const [first] = items;
  const entries = items.flatMap(toEntries);
  const hidden = items.reduce((sum, item) => sum + hiddenCount(item), 0);
  return (
    <Row actor={first.actor} action={items.length === 1 ? actionText(first) : null} time={time}>
      {entries.length === 1 ? <Single entry={entries[0]} /> : <Shelf entries={entries} />}
      {hidden > 0 && <p className="text-subtle mt-4 text-[13px]">И ещё {hidden} в планах</p>}
    </Row>
  );
}

type RowProps = { actor: UserShort; action: string | null; time: string; children: ReactNode };

function Row({ actor, action, time, children }: RowProps) {
  return (
    <article>
      <header className="flex items-center gap-3.5 sm:gap-4">
        <Avatar user={actor} size="menu" />
        <p className="min-w-0 flex-1 text-[15px] leading-snug break-words">
          <Link
            to={profilePath(actor)}
            className="text-text hover:text-accent focus-visible:outline-accent rounded-sm font-bold focus-visible:outline-2"
          >
            {actor.display_name}
          </Link>
          {action !== null && ` ${action}`}
        </p>
        <span className="text-subtle shrink-0 text-[13px] tabular-nums">{time}</span>
      </header>
      {/* Содержимое — под именем: аватары слева читаются как одна колонка */}
      <div className="mt-4 sm:pl-15">{children}</div>
    </article>
  );
}

function Shelf({ entries }: { entries: Entry[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2.5 gap-y-5 sm:grid-cols-5 sm:gap-x-4">
      {entries.map(({ key, title, action, rating }) => (
        <li key={key} className="min-w-0">
          <PosterCard
            title={title}
            status={null}
            badge={rating !== null ? <Rating value={rating} /> : undefined}
            meta={action}
            heading="h3"
          />
        </li>
      ))}
    </ul>
  );
}

function Single({ entry }: { entry: Entry }) {
  const { title, action, rating } = entry;
  return (
    <Link
      to={`/title/${title.id}`}
      className="group focus-visible:outline-accent flex items-center gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 sm:gap-5"
    >
      <span className="rounded-thumb block h-30 w-20 shrink-0 overflow-hidden">
        <Poster path={title.poster_path} title={title.title_ru} small />
      </span>
      <span className="min-w-0">
        <span className="text-text group-hover:text-accent line-clamp-2 font-serif text-[26px] leading-tight break-words transition-colors">
          {title.title_ru}
        </span>
        <span className="text-subtle mt-1 block text-[13px]">
          {categoryLabels[title.category]}
          {title.year !== null && `, ${title.year}`}
        </span>
        <span className="mt-2.5 flex items-center gap-3 text-sm font-semibold">
          {action}
          {rating !== null && (
            <span className="text-accent inline-flex items-center gap-1 font-extrabold tabular-nums">
              <Rating value={rating} />
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}

function Rating({ value }: { value: number }) {
  return (
    <>
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="text-accent size-2.75"
        aria-hidden="true"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
      <span className="sr-only">Оценка: </span>
      {value}
    </>
  );
}

function toEntries(item: EventItem): Entry[] {
  const action = shortAction(item);
  if (item.kind === "planned") {
    return item.titles.map((title) => ({
      key: `${item.id}-${title.id}`,
      title,
      action,
      rating: null,
    }));
  }
  const rating = item.kind === "watched_episode" ? null : item.rating;
  return [{ key: String(item.id), title: item.title, action, rating }];
}

// Сервер отдаёт только первые несколько запланированных
function hiddenCount(item: EventItem): number {
  return item.kind === "planned" ? item.total - item.titles.length : 0;
}
