import type { ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import type { Profile, ProfileStats } from "../../api/types";
import { Button } from "../../components/Button";
import { formatNumber } from "../../format";
import { LibraryGrid } from "../library/LibraryGrid";
import { LibraryTabs } from "../library/LibraryTabs";
import { ReviewList } from "../review/ReviewList";
import { focusSearch } from "../search/focusSearch";
import {
  chipHref,
  chipTabs,
  libraryCounts,
  libraryTotal,
  parseProfileTab,
  parseStatus,
  profileTabCount,
  profileTabLabels,
  profileTabs,
} from "./tabs";
import type { ProfileTab } from "./tabs";

type Props = {
  profile: Profile;
  stats: ProfileStats;
  gridVersion: number; // растёт, когда библиотеку поменяли вне сетки (в ряду «Смотрю сейчас»)
  onChanged: () => void;
  notify: (text: string) => void;
};

export function ProfileTabs({ profile, stats, gridVersion, onChanged, notify }: Props) {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const tab = parseProfileTab(searchParams.get("tab"));
  const status = parseStatus(searchParams.get("status"));
  const userRef = String(profile.id);

  return (
    // min-h-dvh: с коротким списком страница стала бы ниже, и прокрутка прыгнула бы вверх
    <section className="mt-10 min-h-dvh md:mt-14">
      {/* На телефоне вкладки прилипают под шапкой сайта (h-17) */}
      <nav
        aria-label="Разделы профиля"
        className="bg-bg/92 border-line sticky top-17 z-10 -mx-5 flex [scrollbar-width:none] gap-6 overflow-x-auto border-b px-5 backdrop-blur-lg sm:-mx-14 sm:px-14 md:static md:mx-0 md:gap-9 md:px-0 md:backdrop-blur-none"
      >
        {profileTabs.map((t) => (
          <Link
            key={t}
            to={t === "library" ? pathname : `${pathname}?tab=${t}`}
            aria-current={t === tab ? "page" : undefined}
            className="group text-subtle hover:text-text aria-[current=page]:text-text aria-[current=page]:border-accent focus-visible:outline-accent -mb-px flex shrink-0 items-center gap-2 border-b-2 border-transparent pt-3 pb-3.5 text-[15px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:font-bold md:pt-0 md:pb-4.5 md:text-[17px]"
          >
            {profileTabLabels[t]}
            <span className="text-faint group-aria-[current=page]:text-accent text-xs tabular-nums md:text-[13px]">
              {formatNumber(profileTabCount(t, stats))}
            </span>
          </Link>
        ))}
      </nav>

      <div className="mt-5 md:mt-7">
        <TabContent
          tab={tab}
          profile={profile}
          stats={stats}
          status={status}
          pathname={pathname}
          userRef={userRef}
          gridVersion={gridVersion}
          onChanged={onChanged}
          notify={notify}
        />
      </div>
    </section>
  );
}

type ContentProps = Props & {
  tab: ProfileTab;
  status: ReturnType<typeof parseStatus>;
  pathname: string;
  userRef: string;
};

function TabContent(props: ContentProps) {
  const { tab, profile, stats, status, pathname, userRef, gridVersion, onChanged, notify } = props;
  const editable = profile.is_me;

  switch (tab) {
    // Одна сетка на обе вкладки: пока грузится новая, на экране остаётся прежний список
    case "library":
    case "favorites": {
      const isLibrary = tab === "library";
      if (isLibrary && libraryTotal(stats) === 0) return <EmptyLibrary isMe={profile.is_me} />;
      const current = isLibrary ? (status ?? "all") : "favorite";
      return (
        <>
          {isLibrary && (
            <div className="mb-6 md:mb-7">
              <LibraryTabs
                items={chipTabs}
                current={current}
                counts={libraryCounts(stats)}
                to={(t) => chipHref(pathname, t)}
              />
            </div>
          )}
          <LibraryGrid
            userRef={userRef}
            tab={current}
            version={gridVersion}
            editable={editable}
            empty={
              isLibrary ? (
                <p>Здесь пока ничего нет.</p>
              ) : (
                <EmptyCard
                  title="В избранном пусто"
                  text={
                    profile.is_me
                      ? "Отметьте сердцем любимые фильмы и сериалы — они соберутся здесь."
                      : "Любимые фильмы и сериалы появятся здесь."
                  }
                />
              )
            }
            onChanged={onChanged}
            notify={notify}
          />
        </>
      );
    }
    case "reviews": {
      const empty = profile.is_me ? (
        <EmptyCard
          title="Ещё ни одной рецензии"
          text="Откройте фильм или сериал, который недавно посмотрели, — кнопка «Написать рецензию» под описанием."
        >
          <div className="mt-2 w-full max-w-70">
            <Button type="button" onClick={focusSearch}>
              Найти тайтл
            </Button>
          </div>
        </EmptyCard>
      ) : (
        <EmptyCard title="Рецензий пока нет" text="Здесь появятся рецензии этого человека." />
      );
      if (stats.reviews === 0) return empty;
      return (
        <ReviewList
          source={{ kind: "user", userRef }}
          heading="title"
          editable={editable}
          empty={empty}
          onChanged={onChanged}
        />
      );
    }
    case "collections":
      return (
        <EmptyCard
          title="Коллекций пока нет"
          text="Скоро здесь появятся подборки: «Фильмы на дождливый вечер», «Аниме для новичков» — что угодно."
        />
      );
    default: {
      const _exhaustive: never = tab;
      return _exhaustive;
    }
  }
}

function EmptyLibrary({ isMe }: { isMe: boolean }) {
  if (!isMe)
    return (
      <EmptyCard
        title="Библиотека пока пуста"
        text="Здесь появится то, что смотрит этот человек."
      />
    );
  return (
    <EmptyCard
      title="Ваш дневник пока пуст"
      text="Добавьте первый фильм, сериал или аниме — найдите его поиском в шапке."
    >
      <div className="mt-2 w-full max-w-70">
        <Button type="button" onClick={focusSearch}>
          Найти первый тайтл
        </Button>
      </div>
    </EmptyCard>
  );
}

type EmptyCardProps = { title: string; text: string; children?: ReactNode };

function EmptyCard({ title, text, children }: EmptyCardProps) {
  return (
    <div className="bg-surface rounded-card flex flex-col items-center gap-3 px-6 py-12 text-center ring-1 ring-white/6 ring-inset md:py-16">
      <h3 className="text-text font-serif text-3xl leading-tight md:text-4xl">{title}</h3>
      <p className="max-w-110 text-sm leading-relaxed md:text-[15px]">{text}</p>
      {children}
    </div>
  );
}
