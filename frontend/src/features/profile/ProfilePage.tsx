import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { getProfile } from "../../api/profile";
import type { Profile, User } from "../../api/types";
import { Button } from "../../components/Button";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
import { useSession } from "../auth/session";
import { ChangePasswordDialog } from "./ChangePasswordDialog";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { EditProfileDialog } from "./EditProfileDialog";
import type { EditField } from "./editProfile";
import { FollowButton } from "./FollowButton";
import { FollowsDialog } from "./FollowsDialog";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileStats } from "./ProfileStats";
import { ProfileTabs } from "./ProfileTabs";
import { VerifyEmailPrompt } from "./VerifyEmailPrompt";
import { WatchStats } from "./WatchStats";
import { WatchingRail } from "./WatchingRail";
import { followsHref, parseFollowList } from "./follows";
import { profilePath } from "./paths";
import { firstName } from "./tabs";

// /u/:ref — ref это @имя или id. Другой ref — другой человек: всё состояние с нуля.
// Уведомление живёт снаружи: после смены @имени меняется адрес и ProfileView создаётся заново,
// а «Профиль сохранён» должно остаться на экране.
export function ProfilePage() {
  const { ref = "" } = useParams();
  const [notice, setNotice] = useState<NoticeValue | null>(null);
  return (
    <>
      <ProfileView key={ref} userRef={ref} notify={(text) => setNotice({ text })} />
      <Notice notice={notice} onHide={() => setNotice(null)} />
    </>
  );
}

type State =
  | { kind: "loading" }
  | { kind: "not_found" }
  | { kind: "error" }
  | { kind: "ready"; profile: Profile };

type ViewProps = { userRef: string; notify: (text: string) => void };

function ProfileView({ userRef, notify }: ViewProps) {
  const { session, setUser } = useSession();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const followList = parseFollowList(searchParams.get("people"));
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [version, setVersion] = useState(0); // библиотека изменилась: перечитать ряд «Смотрю»
  const [gridVersion, setGridVersion] = useState(0); // …и сетку, если изменение пришло из ряда
  const [editing, setEditing] = useState<EditField | null>(null); // открыто окно — с какого поля
  const [changingPassword, setChangingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false); // открыто окно удаления аккаунта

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

  function handleSaved(user: User) {
    setUser(user); // имя и аватар в шапке сайта
    setEditing(null);
    notify("Профиль сохранён.");
    // Сменили @имя (или впервые его задали) — старая ссылка больше не ведёт сюда
    const path = profilePath(user);
    if (path !== `/u/${userRef}`) navigate(path, { replace: true });
    else void refresh();
  }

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
      // Форма правит пользователя из сессии: в профиле нет языка и часового пояса
      const me = profile.is_me && session.kind === "authed" ? session.user : null;
      return (
        <>
          <main className="pb-16">
            <ProfileHeader
              profile={profile}
              onChanged={refresh}
              me={me}
              onEdit={() => setEditing("display_name")}
              onChangePassword={() => setChangingPassword(true)}
              onDelete={() => setDeleting(true)}
              notify={notify}
            />
            {me !== null && me.email_verified_at === null && (
              <VerifyEmailPrompt email={me.email} notify={notify} />
            )}
            {me !== null && me.username === null && (
              <UsernamePrompt onChoose={() => setEditing("username")} />
            )}
            {stats === null ? (
              <LockCard profile={profile} onChanged={refresh} notify={notify} />
            ) : (
              <>
                <ProfileStats stats={stats} />
                {/* Меняются оба счётчика: и из ряда, и из сетки */}
                {profile.is_me && <WatchStats version={version + gridVersion} />}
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
          {stats !== null && followList !== null && (
            <FollowsDialog
              profile={profile}
              stats={stats}
              list={followList}
              onChanged={() => void refresh()}
              onClose={() => setSearchParams((prev) => followsHref(prev, null), { replace: true })}
            />
          )}
          {me !== null && editing !== null && (
            <EditProfileDialog
              user={me}
              focus={editing}
              onSaved={handleSaved}
              onClose={() => setEditing(null)}
            />
          )}
          {me !== null && changingPassword && (
            <ChangePasswordDialog
              email={me.email}
              onChanged={() => {
                setChangingPassword(false);
                notify("Пароль изменён.");
              }}
              onClose={() => setChangingPassword(false)}
            />
          )}
          {me !== null && deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
        </>
      );
    }
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

// При регистрации @имя не спрашиваем: пока его нет, профиль открывается только по номеру
function UsernamePrompt({ onChoose }: { onChoose: () => void }) {
  return (
    <section className="bg-surface rounded-card mb-5 flex flex-col items-start gap-4 p-5 ring-1 ring-white/6 ring-inset sm:flex-row sm:items-center sm:gap-5 sm:px-6 lg:mb-8">
      <span
        aria-hidden="true"
        className="bg-accent/12 text-accent ring-accent/35 grid size-12 shrink-0 place-items-center rounded-full font-serif text-2xl ring-1 ring-inset"
      >
        @
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-text text-base font-bold">Придумайте @имя</h2>
        <p className="mt-1 text-sm leading-relaxed">
          С именем у профиля будет короткая ссылка, и друзья смогут вас найти.
        </p>
      </div>
      <Button type="button" variant="ghost" fullWidth={false} onClick={onChoose}>
        Выбрать имя
      </Button>
    </section>
  );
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
