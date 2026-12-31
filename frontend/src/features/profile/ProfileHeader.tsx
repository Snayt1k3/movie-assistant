import { Link, useSearchParams } from "react-router";
import type { Profile, User } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { ProBadge } from "../../components/ProBadge";
import { formatNumber, monthYear, pluralWord } from "../../format";
import { FollowButton } from "./FollowButton";
import { ProfileMenu } from "./ProfileMenu";
import { followsHref } from "./follows";
import { profilePath } from "./paths";

type Props = {
  profile: Profile;
  onChanged: () => Promise<void>;
  me: User | null; // null — профиль чужой
  onEdit: () => void;
  onChangePassword: () => void;
  onDelete: () => void;
  notify: (text: string) => void;
};

// py-3 — чтобы на телефоне было легко попасть пальцем
const countClass =
  "hover:text-text focus-visible:outline-accent -my-3 rounded-sm py-3 underline-offset-4 hover:underline focus-visible:outline-2";

export function ProfileHeader({
  profile,
  onChanged,
  me,
  onEdit,
  onChangePassword,
  onDelete,
  notify,
}: Props) {
  const { stats } = profile;
  const [searchParams] = useSearchParams();
  const tag = visibilityTag(profile);

  async function share() {
    const url = new URL(profilePath(profile), location.origin).href;
    // На телефоне — системное «Поделиться», на десктопе обычно его нет: копируем ссылку
    if (navigator.share !== undefined) {
      try {
        await navigator.share({ title: profile.display_name, url });
      } catch {
        // закрыли окно «Поделиться» — это не ошибка
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      notify("Ссылка на профиль скопирована.");
    } catch {
      notify("Не удалось скопировать ссылку.");
    }
  }

  return (
    // Отрицательные поля — свет доходит до краёв колонки. В строку шапка выстраивается
    // только с lg: на планшете кнопки справа оставили бы имени ~200px и оно рвалось бы
    <section className="relative -mx-5 px-5 pt-7 pb-7 sm:-mx-14 sm:px-14 lg:pt-14 lg:pb-11">
      {/* Тёплое пятно света и зерно, как в макете: на всю ширину экрана, снизу гаснут.
          Свет на десктопе — над аватаром: колонка по центру, отсюда calc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 bg-[radial-gradient(rgba(255,255,255,.05)_.7px,transparent_1px),radial-gradient(360px_260px_at_50%_0%,rgba(233,177,90,.12),transparent_70%)] mask-[linear-gradient(black_55%,transparent)] bg-size-[3px_3px,auto] lg:bg-[radial-gradient(rgba(255,255,255,.05)_.7px,transparent_1px),radial-gradient(900px_380px_at_calc(50%-380px)_0%,rgba(233,177,90,.10),transparent_70%)]"
      />
      <div className="relative flex flex-col items-center gap-2.5 text-center lg:flex-row lg:items-end lg:gap-9 lg:text-left">
        {/* Тонкое янтарное кольцо с зазором вокруг аватара */}
        <span className="outline-accent/45 mb-1.5 rounded-full outline-1 outline-offset-3 lg:mb-0 lg:outline-offset-4">
          <Avatar user={profile} size="profile" />
        </span>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-2.5 lg:items-start lg:gap-3.5 lg:pb-1">
          <div className="flex max-w-full items-center gap-4">
            <h1 className="text-text min-w-0 font-serif text-[44px] leading-none break-words lg:text-[68px]">
              {profile.display_name}
            </h1>
            {profile.is_pro && (
              <span className="hidden lg:inline-flex">
                <ProBadge />
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 text-[15px] lg:justify-start lg:text-base">
            {profile.username !== null && (
              <span className="text-muted font-semibold">@{profile.username}</span>
            )}
            {profile.is_pro && (
              <span className="lg:hidden">
                <ProBadge small />
              </span>
            )}
            {profile.follows_you && <Tag>Подписан на вас</Tag>}
            {tag !== null && <Tag>{tag}</Tag>}
            <span className="text-subtle hidden items-center gap-2 lg:inline-flex">
              <CalendarIcon />В Сеансе с {monthYear(profile.created_at)}
            </span>
          </div>
          <span className="text-subtle text-[13px] lg:hidden">
            В Сеансе с {monthYear(profile.created_at)}
          </span>

          {stats !== null && (
            <p className="text-muted flex items-center gap-3 text-sm lg:mt-1 lg:text-[15px]">
              <Link to={followsHref(searchParams, "followers")} className={countClass}>
                <b className="text-text font-extrabold">{formatNumber(stats.followers)}</b>{" "}
                {pluralWord(stats.followers, ["подписчик", "подписчика", "подписчиков"])}
              </Link>
              <span aria-hidden="true" className="bg-faint size-1 rounded-full" />
              <Link to={followsHref(searchParams, "following")} className={countClass}>
                <b className="text-text font-extrabold">{formatNumber(stats.following)}</b>{" "}
                {pluralWord(stats.following, ["подписка", "подписки", "подписок"])}
              </Link>
            </p>
          )}
        </div>

        <div className="mt-1 flex w-full justify-center gap-2.5 lg:mt-0 lg:w-auto lg:gap-3 lg:pb-1.5">
          {me !== null && (
            // На телефоне кнопка тянется на всю строку, на десктопе — по содержимому
            <div className="min-w-0 flex-1 sm:flex-none">
              <Button type="button" variant="ghost" onClick={onEdit}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4.5 shrink-0"
                  aria-hidden="true"
                >
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                </svg>
                Редактировать профиль
              </Button>
            </div>
          )}
          {!profile.is_me && (
            <FollowButton profile={profile} onChanged={onChanged} notify={notify} />
          )}
          {me !== null ? (
            <ProfileMenu
              user={me}
              onShare={() => void share()}
              onChangePassword={onChangePassword}
              onDelete={onDelete}
            />
          ) : (
            <Button
              type="button"
              variant="ghost"
              square
              onClick={() => void share()}
              aria-label="Поделиться профилем"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4.5"
                aria-hidden="true"
              >
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" />
              </svg>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

// Кому виден профиль. Чужим — только если он от них скрыт; себе — если он не публичный
function visibilityTag(profile: Profile): string | null {
  const { profile_visibility: visibility } = profile;
  if (visibility === "public") return null;
  if (profile.is_me) {
    return visibility === "followers" ? "Видят только подписчики" : "Виден только вам";
  }
  if (profile.stats !== null) return null;
  return visibility === "followers" ? "Только для подписчиков" : "Скрытый профиль";
}

function Tag({ children }: { children: string }) {
  return (
    <span className="bg-tag text-muted inline-flex h-6.5 items-center rounded-full px-2.5 text-xs font-bold">
      {children}
    </span>
  );
}

function CalendarIcon() {
  return (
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
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
