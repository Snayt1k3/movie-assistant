import { Link } from "react-router";
import type { ReactNode } from "react";
import type { FeedItem } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { timeAgo } from "../../dates";
import { profilePath } from "../profile/paths";
import { ReviewCard } from "../review/ReviewCard";
import { Poster } from "../title/Poster";
import { categoryLabels } from "../title/labels";
import { actionText, episodeRange } from "./text";

type Title = Extract<FeedItem, { kind: "rated" }>["title"];
type EventItem = Exclude<FeedItem, { kind: "reviewed" }>;

export function FeedCard({ item }: { item: FeedItem }) {
  switch (item.kind) {
    case "reviewed":
      return <ReviewCard review={item.review} heading="both" />;
    case "watched_episode":
      return (
        <EventCard item={item}>
          <TitleRow title={item.title} badge={<Tag>{episodeRange(item)}</Tag>} />
        </EventCard>
      );
    case "completed":
      return (
        <EventCard item={item}>
          <TitleRow
            title={item.title}
            badge={
              <>
                <span className="bg-success/12 text-success inline-flex h-7 items-center rounded-full px-2.5 text-xs font-bold">
                  Просмотрено
                </span>
                {item.rating !== null && <Rating value={item.rating} />}
              </>
            }
          />
        </EventCard>
      );
    case "rated":
      return (
        <EventCard item={item}>
          <TitleRow title={item.title} badge={<Rating value={item.rating} />} />
        </EventCard>
      );
    case "planned":
      return (
        <EventCard item={item}>
          {item.titles.length === 1 ? (
            <TitleRow title={item.titles[0]} badge={null} />
          ) : (
            <ul className="flex flex-wrap items-center gap-2.5">
              {item.titles.map((title) => (
                <li key={title.id}>
                  <Link
                    to={`/title/${title.id}`}
                    aria-label={title.title_ru}
                    title={title.title_ru}
                    className="focus-visible:outline-accent block h-24 w-16 overflow-hidden rounded-lg hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <Poster path={title.poster_path} title={title.title_ru} small />
                  </Link>
                </li>
              ))}
              {item.total > item.titles.length && (
                <li className="text-subtle px-1 text-sm font-bold">
                  +{item.total - item.titles.length}
                </li>
              )}
            </ul>
          )}
        </EventCard>
      );
    default: {
      const _exhaustive: never = item;
      return _exhaustive;
    }
  }
}

function EventCard({ item, children }: { item: EventItem; children: ReactNode }) {
  const { actor } = item;
  return (
    <article className="bg-surface rounded-card flex flex-col gap-4 p-5 ring-1 ring-white/6 ring-inset md:px-6">
      <div className="flex items-center gap-3.5">
        <Avatar user={actor} size="menu" />
        <p className="min-w-0 text-[15px] leading-snug break-words">
          <Link
            to={profilePath(actor)}
            className="text-text hover:text-accent focus-visible:outline-accent rounded-sm font-bold focus-visible:outline-2"
          >
            {actor.display_name}
          </Link>{" "}
          {actionText(item)}
          <span className="text-faint block text-[13px]">{timeAgo(item.created_at)}</span>
        </p>
      </div>
      {children}
    </article>
  );
}

function TitleRow({ title, badge }: { title: Title; badge: ReactNode }) {
  const meta = [categoryLabels[title.category], title.year].filter((x) => x !== null).join(" · ");
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <Link
        to={`/title/${title.id}`}
        className="group focus-visible:outline-accent flex min-w-50 flex-1 items-center gap-3.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <span className="block h-18 w-12 shrink-0 overflow-hidden rounded-lg">
          <Poster path={title.poster_path} title={title.title_ru} small />
        </span>
        <span className="min-w-0">
          <span className="text-text group-hover:text-accent line-clamp-2 text-base font-bold break-words">
            {title.title_ru}
          </span>
          <span className="text-subtle block text-[13px]">{meta}</span>
        </span>
      </Link>
      {badge !== null && <span className="flex items-center gap-2">{badge}</span>}
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="bg-accent/14 text-accent inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-bold whitespace-nowrap tabular-nums">
      {children}
    </span>
  );
}

function Rating({ value }: { value: number }) {
  return (
    <span className="bg-accent text-on-accent inline-flex h-7.5 items-center rounded-[9px] px-2.5 text-[15px] font-extrabold tabular-nums">
      <span className="sr-only">Оценка: </span>
      {value}
    </span>
  );
}
