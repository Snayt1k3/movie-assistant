import { useState } from "react";
import { Link } from "react-router";
import { likeComment } from "../../api/comments";
import type { Comment } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { LikeButton } from "../../components/LikeButton";
import { timeAgo } from "../../dates";
import { profilePath } from "../profile/paths";

type Props = {
  comment: Comment;
  onReply: (comment: Comment) => void;
  onDelete: (comment: Comment) => Promise<boolean>; // true — удалён
};

const actionClass =
  "hover:text-text focus-visible:outline-accent h-11 cursor-pointer rounded-sm font-semibold focus-visible:outline-2 disabled:cursor-default disabled:opacity-60";

export function CommentRow({ comment, onReply, onDelete }: Props) {
  const { author, reply_to: replyTo } = comment;
  const [revealed, setRevealed] = useState(!comment.has_spoilers);
  const [removal, setRemoval] = useState<"idle" | "confirm" | "deleting" | "error">("idle");

  async function remove() {
    setRemoval("deleting");
    if (!(await onDelete(comment))) setRemoval("error");
  }

  return (
    <article className="flex gap-3">
      <Avatar user={author} size="comment" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <Link
            to={profilePath(author)}
            className="text-text hover:text-accent focus-visible:outline-accent rounded-sm font-bold break-words focus-visible:outline-2"
          >
            {author.display_name}
          </Link>
          <span className="text-faint text-xs">{timeAgo(comment.created_at)}</span>
        </p>
        {replyTo !== null && (
          <p className="text-subtle truncate text-xs">Ответ: {replyTo.display_name}</p>
        )}
        {revealed ? (
          <p className="text-text/90 mt-1 text-sm leading-relaxed break-words whitespace-pre-line">
            {comment.body}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="bg-danger/12 text-danger hover:bg-danger/18 focus-visible:outline-accent mt-1.5 h-11 cursor-pointer rounded-xl px-4 text-[13px] font-bold focus-visible:outline-2"
          >
            Есть спойлеры · показать
          </button>
        )}
        <div className="-mb-2 flex flex-wrap items-center gap-x-4 text-[13px]">
          <LikeButton
            likes={comment.likes}
            isLiked={comment.is_liked}
            onToggle={(liked) => likeComment(comment.id, liked)}
          />
          <button type="button" onClick={() => onReply(comment)} className={actionClass}>
            Ответить
          </button>
          {comment.can_delete &&
            (removal === "idle" ? (
              <button type="button" onClick={() => setRemoval("confirm")} className={actionClass}>
                Удалить
              </button>
            ) : (
              <>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setRemoval("idle")}
                  className={actionClass}
                >
                  Оставить
                </button>
                <button
                  type="button"
                  onClick={() => void remove()}
                  disabled={removal === "deleting"}
                  className={`${actionClass} text-danger`}
                >
                  Точно удалить
                </button>
              </>
            ))}
        </div>
        {removal === "error" && (
          <p role="alert" className="text-danger mt-1 text-xs">
            Не удалось удалить. Попробуйте ещё раз.
          </p>
        )}
      </div>
    </article>
  );
}
