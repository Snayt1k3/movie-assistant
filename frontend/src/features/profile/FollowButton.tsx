import { useState } from "react";
import { setFollowing } from "../../api/profile";
import type { Profile } from "../../api/types";

type Props = {
  profile: Profile;
  onChanged: () => Promise<void>; // перечитать профиль: счётчики и видимость поменялись
  notify: (text: string) => void;
};

const base =
  "group rounded-control focus-visible:outline-accent inline-flex h-13 w-full cursor-pointer items-center justify-center gap-2.5 px-5 text-[15px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-3 disabled:cursor-default sm:w-49";

// Ширина постоянная (196px): смена текста не двигает шапку
export function FollowButton({ profile, onChanged, notify }: Props) {
  const [pending, setPending] = useState(false);
  const following = profile.is_following;

  async function toggle() {
    setPending(true);
    const r = await setFollowing(String(profile.id), !following);
    if (r.kind === "ok") {
      await onChanged(); // кнопка остаётся «в процессе», пока не придёт новый профиль
    } else {
      console.error(r.message);
      notify(following ? "Не удалось отписаться." : "Не удалось подписаться.");
    }
    setPending(false);
  }

  if (pending) {
    return (
      <button type="button" disabled className={`${base} bg-accent text-on-accent`}>
        <span
          aria-hidden="true"
          className="border-on-accent/25 border-t-on-accent size-4 rounded-full border-2 motion-safe:animate-spin"
        />
        {following ? "Отписываем…" : "Подписываем…"}
      </button>
    );
  }

  if (following) {
    return (
      <button
        type="button"
        onClick={() => void toggle()}
        className={`${base} bg-sunken text-text hover:text-danger focus-visible:text-danger hover:ring-danger/55 focus-visible:ring-danger/55 ring-1 ring-white/14 ring-inset`}
      >
        {/* В покое — галочка и «Вы подписаны», при наведении и фокусе — крестик и «Отписаться» */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-success size-4.5 group-hover:hidden group-focus-visible:hidden"
          aria-hidden="true"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="hidden size-4.5 group-hover:block group-focus-visible:block"
          aria-hidden="true"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
        <span className="group-hover:hidden group-focus-visible:hidden">Вы подписаны</span>
        <span className="hidden group-hover:inline group-focus-visible:inline">Отписаться</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      className={`${base} bg-accent text-on-accent hover:bg-accent-hover`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="size-4.5"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      Подписаться
    </button>
  );
}
