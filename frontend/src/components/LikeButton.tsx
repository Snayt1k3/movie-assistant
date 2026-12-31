import { useRef, useState } from "react";
import type { ApiResult } from "../api/result";
import type { Like } from "../api/types";

type Props = {
  likes: number;
  isLiked: boolean;
  onToggle: (liked: boolean) => Promise<ApiResult<Like>>;
};

// Лайк виден сразу, не дожидаясь сервера; не сохранился — возвращается как было
export function LikeButton({ likes, isLiked, onToggle }: Props) {
  const [like, setLike] = useState<Like>({ likes, is_liked: isLiked });
  const busy = useRef(false);

  async function toggle() {
    if (busy.current) return;
    busy.current = true;
    const before = like;
    const liked = !before.is_liked;
    setLike({ likes: before.likes + (liked ? 1 : -1), is_liked: liked });
    const r = await onToggle(liked);
    busy.current = false;
    if (r.kind === "error") console.error(r.message);
    setLike(r.kind === "ok" ? r.data : before);
  }

  return (
    <button
      type="button"
      aria-pressed={like.is_liked}
      aria-label={`Нравится, ${like.likes}`}
      onClick={() => void toggle()}
      className="text-muted hover:text-text aria-pressed:text-accent focus-visible:outline-accent inline-flex h-11 min-w-11 cursor-pointer items-center gap-1.5 rounded-sm text-[13px] font-bold tabular-nums focus-visible:outline-2"
    >
      <svg
        viewBox="0 0 24 24"
        fill={like.is_liked ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        className="size-4"
        aria-hidden="true"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
      {like.likes > 0 && like.likes}
    </button>
  );
}
