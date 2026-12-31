import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { likeReview } from "../../api/comments";
import type { Review } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { LikeButton } from "../../components/LikeButton";
import { CommentsDialog } from "../comments/CommentsDialog";
import { timeAgo } from "../../dates";
import { plural } from "../../format";
import { profilePath } from "../profile/paths";
import { Poster } from "../title/Poster";
import { categoryLabels } from "../title/labels";
import { reviewDate, splitReview, visibilityNotes } from "./text";

export type ReviewHeading = "title" | "author" | "both";

type Props = {
  review: Review;
  // о чём шапка: тайтл — в профиле автора, автор — на странице тайтла, оба — в ленте
  heading: ReviewHeading;
  onEdit?: () => void; // только у своей рецензии
};

const linkClass =
  "text-accent hover:text-accent-hover focus-visible:outline-accent cursor-pointer rounded-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2";

export function ReviewCard({ review, heading, onEdit }: Props) {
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
      {heading === "both" && <AuthorHeading review={review} feed />}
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

// feed — в ленте: что сделал и когда, как у соседних событий
function AuthorHeading({ review, feed = false }: { review: Review; feed?: boolean }) {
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
          {feed ? `пишет рецензию · ${timeAgo(review.created_at)}` : reviewDate(review.created_at)}
          {review.edited_at !== null && " · изменено"}
        </span>
      </span>
    </Link>
  );
}
