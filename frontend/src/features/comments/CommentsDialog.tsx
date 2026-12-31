import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { COMMENT_MAX, addComment, deleteComment, getComments } from "../../api/comments";
import type { Comment, Review } from "../../api/types";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { CommentRow } from "./CommentRow";

type Ready = {
  kind: "ready";
  items: Comment[]; // загружены по порядку, их число — смещение следующей страницы
  added: Comment[]; // написаны здесь; если конец списка ещё не загружен, показываем их в конце
  hasMore: boolean;
  more: "idle" | "loading" | "error";
};
type State = { kind: "loading" } | { kind: "error" } | Ready;

type Props = {
  review: Review;
  onCountChange: (change: number) => void;
  onClose: () => void;
};

const textButtonClass =
  "text-accent hover:text-accent-hover focus-visible:outline-accent h-11 cursor-pointer rounded-sm text-sm font-bold focus-visible:outline-2 disabled:cursor-default disabled:opacity-60";

// Комментарии к рецензии: список, ответ, удаление
export function CommentsDialog({ review, onCountChange, onClose }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [body, setBody] = useState("");
  const [hasSpoilers, setHasSpoilers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const length = Array.from(body.trim()).length;

  useEffect(() => {
    let cancelled = false;
    getComments(review.id, 0).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setState({ kind: "error" });
        return;
      }
      const { items, has_more } = r.data;
      setState({ kind: "ready", items, added: [], hasMore: has_more, more: "idle" });
    });
    return () => {
      cancelled = true;
    };
  }, [review.id, attempt]);

  function updateReady(change: (ready: Ready) => Ready) {
    setState((prev) => (prev.kind === "ready" ? change(prev) : prev));
  }

  async function loadMore() {
    if (state.kind !== "ready") return;
    updateReady((ready) => ({ ...ready, more: "loading" }));
    const r = await getComments(review.id, state.items.length);
    if (r.kind === "error") {
      console.error(r.message);
      updateReady((ready) => ({ ...ready, more: "error" }));
      return;
    }
    updateReady((ready) => {
      const known = new Set(ready.items.map((item) => item.id));
      const items = [...ready.items, ...r.data.items.filter((item) => !known.has(item.id))];
      const loaded = new Set(items.map((item) => item.id));
      return {
        ...ready,
        items,
        added: ready.added.filter((item) => !loaded.has(item.id)),
        hasMore: r.data.has_more,
        more: "idle",
      };
    });
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    if (length === 0) {
      setError("Напишите что-нибудь.");
      input.current?.focus();
      return;
    }
    if (length > COMMENT_MAX) {
      setError(`Слишком длинно: до ${COMMENT_MAX.toLocaleString("ru")} знаков.`);
      return;
    }

    setSending(true);
    setError(null);
    const r = await addComment(review.id, {
      body,
      has_spoilers: hasSpoilers,
      reply_to: replyTo?.id ?? null,
    });
    setSending(false);
    switch (r.kind) {
      case "ok":
        updateReady((ready) =>
          ready.hasMore
            ? { ...ready, added: [...ready.added, r.comment] }
            : { ...ready, items: [...ready.items, r.comment] },
        );
        onCountChange(1);
        setBody("");
        setHasSpoilers(false);
        setReplyTo(null);
        // свой комментарий — последний: показываем его, когда он уже в списке
        requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight }));
        return;
      case "gone":
        setError(
          replyTo !== null
            ? "Этот комментарий удалён. Отмените ответ, чтобы написать отдельно."
            : "Рецензию удалили или скрыли.",
        );
        return;
      case "too_many":
        setError("Слишком много комментариев подряд. Подождите несколько минут.");
        return;
      case "error":
        console.error(r.message);
        setError("Не удалось отправить. Попробуйте ещё раз.");
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  // true — удалён
  async function handleDelete(comment: Comment): Promise<boolean> {
    const r = await deleteComment(comment.id);
    if (r.kind === "error") {
      console.error(r.message);
      return false;
    }
    const others = (item: Comment) => item.id !== comment.id;
    updateReady((ready) => ({
      ...ready,
      items: ready.items.filter(others),
      added: ready.added.filter(others),
    }));
    if (replyTo?.id === comment.id) setReplyTo(null);
    onCountChange(-1);
    return true;
  }

  return (
    <Dialog labelledBy="comments-title" size="lg" onClose={onClose}>
      <div className="flex h-full flex-col sm:max-h-[calc(100dvh-4rem)]">
        <div className="border-line flex items-start justify-between gap-4 border-b px-5 pt-5 pb-4 sm:px-8 sm:pt-7">
          <div className="min-w-0">
            <h2
              id="comments-title"
              className="text-text font-serif text-[30px] leading-none sm:text-[38px]"
            >
              Комментарии
            </h2>
            <p className="mt-2 truncate text-sm">
              {review.title.title_ru} · рецензия, {review.author.display_name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="bg-raised hover:text-text focus-visible:outline-accent grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl focus-visible:outline-2"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-4.5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div ref={list} className="min-h-40 flex-1 overflow-y-auto px-5 py-5 sm:px-8">
          <CommentsContent
            state={state}
            onRetry={() => {
              setState({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
            onMore={() => void loadMore()}
            onReply={(comment) => {
              setReplyTo(comment);
              input.current?.focus();
            }}
            onDelete={handleDelete}
          />
        </div>

        <form
          noValidate
          onSubmit={(e) => void handleSubmit(e)}
          className="border-line border-t px-5 pt-4 pb-5 sm:px-8 sm:pb-7"
        >
          {replyTo !== null && (
            <p className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                Ответ: <b className="text-text">{replyTo.author.display_name}</b>
              </span>
              <button type="button" onClick={() => setReplyTo(null)} className={textButtonClass}>
                Отменить
              </button>
            </p>
          )}
          <label>
            <span className="sr-only">Ваш комментарий</span>
            <textarea
              ref={input}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={2}
              placeholder="Ваш комментарий"
              aria-invalid={error !== null && length === 0}
              className="rounded-control bg-raised text-text ring-faint focus:ring-accent aria-invalid:ring-danger placeholder:text-faint block max-h-50 w-full resize-y px-4 py-3 text-base leading-relaxed ring-1 outline-hidden ring-inset focus:ring-2"
            />
          </label>
          {error !== null && (
            <p role="alert" className="text-danger mt-2 text-sm">
              {error}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={hasSpoilers}
                onChange={(e) => setHasSpoilers(e.target.checked)}
                className="accent-accent size-5 cursor-pointer"
              />
              Есть спойлеры
            </label>
            <Button type="submit" fullWidth={false} disabled={sending}>
              {sending ? "Отправляем…" : "Отправить"}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}

type ContentProps = {
  state: State;
  onRetry: () => void;
  onMore: () => void;
  onReply: (comment: Comment) => void;
  onDelete: (comment: Comment) => Promise<boolean>;
};

function CommentsContent({ state, onRetry, onMore, onReply, onDelete }: ContentProps) {
  switch (state.kind) {
    case "loading":
      return (
        <p role="status" className="text-sm">
          Загружаем…
        </p>
      );
    case "error":
      return (
        <div role="alert" className="text-sm">
          <p>Не удалось загрузить комментарии.</p>
          <button type="button" onClick={onRetry} className={textButtonClass}>
            Повторить
          </button>
        </div>
      );
    case "ready": {
      const { items, added, hasMore, more } = state;
      if (items.length === 0 && added.length === 0) {
        return <p className="text-sm">Комментариев пока нет. Начните разговор.</p>;
      }
      const row = (comment: Comment) => (
        <li key={comment.id}>
          <CommentRow comment={comment} onReply={onReply} onDelete={onDelete} />
        </li>
      );
      return (
        <ul className="space-y-5">
          {items.map(row)}
          {hasMore && (
            <li>
              {more === "error" && (
                <p role="alert" className="text-danger text-sm">
                  Не удалось загрузить продолжение.
                </p>
              )}
              <button
                type="button"
                onClick={onMore}
                disabled={more === "loading"}
                className={textButtonClass}
              >
                {more === "loading" ? "Загружаем…" : "Показать ещё"}
              </button>
            </li>
          )}
          {added.map(row)}
        </ul>
      );
    }
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}
