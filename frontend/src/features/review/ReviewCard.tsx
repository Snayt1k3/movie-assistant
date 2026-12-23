import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Review } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { profilePath } from "../profile/paths";
import { Poster } from "../title/Poster";
import { categoryLabels } from "../title/labels";
import { reviewDate, splitReview, visibilityNotes } from "./text";

type Props = {
  review: Review;
  // о чём шапка: тайтл — в профиле автора, автор — на странице тайтла
  heading: "title" | "author";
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
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const { lead, rest } = splitReview(review.body);
  const date = reviewDate(review.created_at);
  const note = own ? visibilityNotes[review.visibility] : null;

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
      <div className="flex items-center gap-3.5">
        {heading === "title" ? <TitleHeading review={review} /> : <AuthorHeading review={review} />}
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

      {(heading === "title" || own || (revealed && (clamped || expanded))) && (
        <div className="border-line text-faint mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-3.5 text-[13px]">
          <span>
            {heading === "title" && date}
            {heading === "title" && note !== null && " · "}
            {note}
          </span>
          <span className="flex gap-4">
            {revealed && (clamped || expanded) && (
              <button type="button" onClick={() => setExpanded((v) => !v)} className={linkClass}>
                {expanded ? "Свернуть" : "Читать полностью"}
              </button>
            )}
            {own && (
              <button type="button" onClick={onEdit} className={linkClass}>
                Изменить
              </button>
            )}
          </span>
        </div>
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
