import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getProfile } from "../../api/profile";
import type { Profile } from "../../api/types";
import { Button } from "../../components/Button";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
import { FollowButton } from "./FollowButton";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileStats } from "./ProfileStats";
import { ProfileTabs } from "./ProfileTabs";
import { WatchingRail } from "./WatchingRail";
import { firstName } from "./tabs";

// /u/:ref — ref это @имя или id. Другой ref — другой человек: всё состояние с нуля.
export function ProfilePage() {
  const { ref = "" } = useParams();
  return <ProfileView key={ref} userRef={ref} />;
}

type State =
  | { kind: "loading" }
  | { kind: "not_found" }
  | { kind: "error" }
  | { kind: "ready"; profile: Profile };

function ProfileView({ userRef }: { userRef: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [version, setVersion] = useState(0); // библиотека изменилась: перечитать ряд «Смотрю»
  const [gridVersion, setGridVersion] = useState(0); // …и сетку, если изменение пришло из ряда
  const [notice, setNotice] = useState<NoticeValue | null>(null);
  const notify = (text: string) => setNotice({ text });

  useEffect(() => {
    let cancelled = false;
    getProfile(userRef).then((r) => {
      if (cancelled) return;
      if (r.kind === "ok") setState({ kind: "ready", profile: r.profile });
      else if (r.kind === "not_found") setState({ kind: "not_found" });
      else {
        console.error(r.message);
        setState({ kind: "error" });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userRef, attempt]);

  // Тихое обновление: страница остаётся на месте, меняются числа и видимость.
  // Ошибку не показываем — на экране останутся прежние данные.
  const refresh = useCallback(async () => {
    const r = await getProfile(userRef);
    if (r.kind === "ok") setState({ kind: "ready", profile: r.profile });
    else if (r.kind === "error") console.error(r.message);
  }, [userRef]);

  function retry() {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  }

  switch (state.kind) {
    case "loading":
      return <ProfileSkeleton />;
    case "not_found":
      return <NotFound />;
    case "error":
      return (
        <main role="alert" className="max-w-80 pt-12 pb-16">
          <p className="mb-5">Не удалось загрузить профиль.</p>
          <Button type="button" onClick={retry}>
            Повторить
          </Button>
        </main>
      );
    case "ready": {
      const { profile } = state;
      const { stats } = profile;
      return (
        <>
          <main className="pb-16">
            <ProfileHeader profile={profile} onChanged={refresh} notify={notify} />
            {stats === null ? (
              <LockCard profile={profile} onChanged={refresh} notify={notify} />
            ) : (
              <>
                <ProfileStats stats={stats} />
                <WatchingRail
                  profile={profile}
                  version={version}
                  onChanged={() => {
                    setGridVersion((n) => n + 1);
                    void refresh();
                  }}
                  notify={notify}
                />
                <ProfileTabs
                  profile={profile}
                  stats={stats}
                  gridVersion={gridVersion}
                  onChanged={() => {
                    setVersion((n) => n + 1);
                    void refresh();
                  }}
                  notify={notify}
                />
              </>
            )}
          </main>
          <Notice notice={notice} onHide={() => setNotice(null)} />
        </>
      );
    }
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

type LockProps = {
  profile: Profile;
  onChanged: () => Promise<void>;
  notify: (text: string) => void;
};

// Профиль скрыт от зрителя: вместо статистики и библиотеки
function LockCard({ profile, onChanged, notify }: LockProps) {
  const forFollowers = profile.profile_visibility === "followers";
  return (
    <section className="bg-surface rounded-card mx-auto flex max-w-140 flex-col items-center gap-3 px-6 py-12 text-center ring-1 ring-white/6 ring-inset md:mt-4 md:py-16">
      <span
        className={
          forFollowers
            ? "bg-accent/12 text-accent ring-accent/35 mb-2 grid size-14 place-items-center rounded-full ring-1 ring-inset"
            : "bg-tag text-muted mb-2 grid size-14 place-items-center rounded-full ring-1 ring-white/12 ring-inset"
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-6"
          aria-hidden="true"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </span>
      <h2 className="text-text font-serif text-[32px] leading-tight">
        {forFollowers ? "Подпишитесь, чтобы видеть библиотеку" : "Профиль скрыт"}
      </h2>
      <p className="max-w-100 text-sm leading-relaxed md:text-[15px]">
        {forFollowers
          ? `${firstName(profile.display_name)} показывает статистику, оценки и списки только своим подписчикам.`
          : "Статистику, оценки и списки видит только владелец профиля."}
      </p>
      {forFollowers && !profile.is_following && (
        <div className="mt-3 w-full sm:w-auto">
          <FollowButton profile={profile} onChanged={onChanged} notify={notify} />
        </div>
      )}
    </section>
  );
}

function NotFound() {
  return (
    <main className="flex flex-col items-center px-2 pt-16 pb-20 text-center md:pt-24">
      <p className="text-accent text-xs font-semibold tracking-[.16em] uppercase">
        404 · Плёнка оборвалась
      </p>
      <h1 className="text-text mt-4 font-serif text-5xl leading-tight md:text-7xl">
        Пользователь не найден
      </h1>
      <p className="mt-4 max-w-110 text-[15px] leading-relaxed">
        Возможно, он сменил @имя или удалил профиль. Проверьте ссылку.
      </p>
      <Link
        to="/"
        className="rounded-control bg-accent text-on-accent hover:bg-accent-hover focus-visible:outline-accent mt-8 inline-flex h-13 items-center px-6 text-[15px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-3"
      >
        На главную
      </Link>
    </main>
  );
}

function ProfileSkeleton() {
  return (
    <main role="status" className="pt-7 lg:pt-14">
      <span className="sr-only">Загрузка профиля</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="flex flex-col items-center gap-3 lg:flex-row lg:items-end lg:gap-9">
          <div className="bg-surface size-26 rounded-full lg:size-37" />
          <div className="flex flex-col items-center gap-3 lg:items-start">
            <div className="bg-surface h-11 w-56 rounded-lg lg:h-16 lg:w-96" />
            <div className="bg-surface h-4 w-40 rounded" />
            <div className="bg-surface h-4 w-52 rounded" />
          </div>
        </div>
        <div className="bg-surface rounded-card mt-10 h-36 md:mt-14 md:h-72" />
        <div className="mt-10 grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-6 lg:gap-x-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-control bg-surface aspect-2/3" />
          ))}
        </div>
      </div>
    </main>
  );
}
