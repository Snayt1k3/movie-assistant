import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { likeReview } from "../../api/comments";
import type { Review } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { LikeButton } from "../../components/LikeButton";
import { CommentsDialog } from "../comments/CommentsDialog";
import { plural } from "../../format";
import { profilePath } from "../profile/paths";
import { Poster } from "../title/Poster";
import { categoryLabels } from "../title/labels";
import { reviewDate, splitReview, visibilityNotes } from "./text";

export type ReviewHeading = "title" | "author" | "still";

type Props = {
  review: Review;
  // о чём шапка: тайтл — в профиле автора, автор — на странице тайтла,
  // still — кадр с названием в ленте, автор там написан над карточкой
  heading: ReviewHeading;
  stillPath?: string | null; // кадр для heading="still"; нет — обычная шапка с постером
  onEdit?: () => void; // только у своей рецензии
};

const linkClass =
  "text-accent hover:text-accent-hover focus-visible:outline-accent cursor-pointer rounded-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2";

export function ReviewCard({ review, heading, stillPath = null, onEdit }: Props) {
  const own = onEdit !== undefined;
  // свою рецензию автор видит без заслонки
  const [revealed, setRevealed] = useState(own || !review.has_spoilers);
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  const [comments, setComments] = useState(review.comments);
  const [commenting, setCommenting] = useState(false);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const { lead, rest } = splitReview(review.body);
  const date = reviewDate(review.created_at);
  const note = own ? visibilityNotes[review.visibility] : null;
  const details = [heading === "title" ? date : null, note].filter((x) => x !== null).join(" · ");

  // «Читать полностью» — только если текст правда обрезан
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (el === null || expanded) return;
    const check = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, revealed, review.body]);

  return (
    <article className="bg-surface rounded-card flex flex-col gap-4 p-5 ring-1 ring-white/6 ring-inset md:p-6">
      {heading === "still" && stillPath !== null ? (
        <StillHeading review={review} path={stillPath} />
      ) : (
        <div className="flex items-center gap-3.5">
          {heading !== "author" ? (
            <TitleHeading review={review} />
          ) : (
            <AuthorHeading review={review} />
          )}
          {review.rating !== null && (
            <span className="bg-accent text-on-accent inline-flex h-7.5 shrink-0 items-center rounded-[9px] px-2.5 text-[15px] font-extrabold tabular-nums">
              <span className="sr-only">Оценка: </span>
              {review.rating}
            </span>
          )}
        </div>
      )}

      {review.has_spoilers && (
        <span className="bg-danger/12 text-danger inline-flex h-6 items-center self-start rounded-full px-2.5 text-xs font-bold">
          Есть спойлеры
        </span>
      )}

      {revealed ? (
        <div className="space-y-3">
          {lead !== null && (
            <p className="text-text font-serif text-[22px] leading-tight break-words">{lead}</p>
          )}
          <p
            ref={bodyRef}
            className={`text-sm leading-relaxed break-words whitespace-pre-line ${expanded ? "" : "line-clamp-6"}`}
          >
            {rest}
          </p>
        </div>
      ) : (
        <div className="bg-sunken rounded-control flex flex-col items-start gap-2 px-4 py-3.5 text-sm">
          <p>Автор предупредил о спойлерах.</p>
          <button type="button" onClick={() => setRevealed(true)} className={linkClass}>
            Показать текст
          </button>
        </div>
      )}

      {details !== "" && <p className="text-faint mt-auto text-[13px]">{details}</p>}

      <div
        className={`border-line -mb-2 flex flex-wrap items-center gap-x-5 border-t pt-1.5 text-[13px] ${details === "" ? "mt-auto" : ""}`}
      >
        <LikeButton
          likes={review.likes}
          isLiked={review.is_liked}
          onToggle={(liked) => likeReview(review.id, liked)}
        />
        <button
          type="button"
          onClick={() => setCommenting(true)}
          className="hover:text-text focus-visible:outline-accent inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-sm font-bold tabular-nums focus-visible:outline-2"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
            aria-hidden="true"
          >
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </svg>
          {comments === 0
            ? "Комментировать"
            : plural(comments, ["комментарий", "комментария", "комментариев"])}
        </button>
        <span className="ml-auto flex gap-4">
          {revealed && (clamped || expanded) && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className={`${linkClass} h-11`}
            >
              {expanded ? "Свернуть" : "Читать полностью"}
            </button>
          )}
          {own && (
            <button type="button" onClick={onEdit} className={`${linkClass} h-11`}>
              Изменить
            </button>
          )}
        </span>
      </div>

      {commenting && (
        <CommentsDialog
          review={review}
          onCountChange={(change) => setComments((n) => Math.max(0, n + change))}
          onClose={() => setCommenting(false)}
        />
      )}
    </article>
  );
}

function TitleHeading({ review }: { review: Review }) {
  const { title } = review;
  const meta = [categoryLabels[title.category], title.year].filter((x) => x !== null).join(" · ");
  return (
    <Link
      to={`/title/${title.id}`}
      className="group focus-visible:outline-accent flex min-w-0 flex-1 items-center gap-3.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <span className="block h-18 w-12 shrink-0 overflow-hidden rounded-lg">
        <Poster path={title.poster_path} title={title.title_ru} small />
      </span>
      <span className="min-w-0">
        <span className="text-text group-hover:text-accent block truncate text-base font-bold">
          {title.title_ru}
        </span>
        <span className="text-subtle block text-[13px]">{meta}</span>
      </span>
    </Link>
  );
}

// Широкий кадр из фильма, внизу растворяется в карточке
function StillHeading({ review, path }: { review: Review; path: string }) {
  const { title, rating } = review;
  return (
    <Link
      to={`/title/${title.id}`}
      className="group rounded-t-card focus-visible:outline-accent relative -mx-5 -mt-5 flex aspect-video items-end overflow-hidden focus-visible:outline-2 sm:aspect-[21/9] md:-mx-6 md:-mt-6"
    >
      <img
        src={`https://image.tmdb.org/t/p/w1280${path}`}
        alt=""
        loading="lazy"
        className="bg-raised absolute inset-x-0 top-0 h-[calc(100%-1px)] w-full object-cover" // без 1px внизу видна полоска на стыке
      />
      <span
        aria-hidden="true"
        className="from-surface via-surface/60 absolute inset-0 bg-linear-to-t via-35% to-transparent to-80%"
      />
      <span className="relative flex w-full items-end justify-between gap-4 px-5 pb-1 md:px-6">
        <span className="min-w-0">
          <span className="text-text group-hover:text-accent line-clamp-2 font-serif text-[32px] leading-none break-words transition-colors sm:text-[44px]">
            {title.title_ru}
          </span>
          <span className="mt-2 block text-[13px]">
            {categoryLabels[title.category]}
            {title.year !== null && `, ${title.year}`}
          </span>
        </span>
        {rating !== null && (
          <span className="bg-accent text-on-accent grid size-12 shrink-0 place-items-center rounded-full text-xl font-extrabold tabular-nums">
            <span className="sr-only">Оценка: </span>
            {rating}
          </span>
        )}
      </span>
    </Link>
  );
}

function AuthorHeading({ review }: { review: Review }) {
  const { author } = review;
  return (
    <Link
      to={profilePath(author)}
      className="group focus-visible:outline-accent flex min-w-0 flex-1 items-center gap-3.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <Avatar user={author} size="row" />
      <span className="min-w-0">
        <span className="text-text group-hover:text-accent block truncate text-base font-bold">
          {author.display_name}
        </span>
        <span className="text-subtle block text-[13px]">
          {reviewDate(review.created_at)}
          {review.edited_at !== null && " · изменено"}
        </span>
      </span>
    </Link>
  );
}
