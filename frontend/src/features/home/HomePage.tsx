import { useEffect, useRef, useState } from "react";
import { getCalendar, getUpNext } from "../../api/home";
import { getLibraryCounts, markNextEpisode } from "../../api/library";
import type { CalendarItem, UpNextItem, User } from "../../api/types";
import { Button } from "../../components/Button";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
import { nextEpisodeNotice } from "../library/nextEpisode";
import { firstName } from "../profile/tabs";
import { ContinueRail } from "./ContinueRail";
import { Hero } from "./Hero";
import { ReleasesRail } from "./ReleasesRail";
import { WeekCalendar } from "./WeekCalendar";
import { NothingNext, Welcome } from "./Welcome";
import { addDays, greeting, longDate, todayIn, weekStart } from "../../dates";
import { keepOrder, randomFirst, weekSummary } from "./upNext";

type Ready = {
  kind: "ready";
  today: string;
  upNext: UpNextItem[];
  week: CalendarItem[] | null; // null — календарь не загрузился, остальное работает и без него
  libraryEmpty: boolean;
};

type State = { kind: "loading" } | { kind: "error" } | Ready;

async function loadHome(user: User): Promise<State> {
  const today = todayIn(user.timezone);
  const monday = weekStart(today);
  const [upNext, week] = await Promise.all([getUpNext(), getCalendar(monday, addDays(monday, 6))]);
  if (upNext.kind === "error") {
    console.error(upNext.message);
    return { kind: "error" };
  }
  if (week.kind === "error") console.error(week.message);

  return {
    kind: "ready",
    today,
    upNext: randomFirst(upNext.data),
    week: week.kind === "ok" ? week.data : null,
    libraryEmpty: upNext.data.length === 0 && (await isLibraryEmpty(user)),
  };
}

async function isLibraryEmpty(user: User): Promise<boolean> {
  const r = await getLibraryCounts(String(user.id));
  if (r.kind === "error") {
    console.error(r.message);
    return false;
  }
  return r.data !== null && Object.values(r.data.byStatus).every((n) => n === 0);
}

type Props = { user: User };

export function HomePage({ user }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [version, setVersion] = useState(0); // растёт, когда данные пора перечитать
  const [notice, setNotice] = useState<NoticeValue | null>(null);
  const marking = useRef(new Set<number>()); // тайтлы, по которым «+1» ещё выполняется

  useEffect(() => {
    let cancelled = false;
    loadHome(user).then((next) => {
      if (cancelled) return;
      setState((prev) => {
        if (prev.kind !== "ready") return next;
        // Обновление после отметки: страница остаётся на месте, даже если запрос не удался
        if (next.kind !== "ready") return prev;
        return { ...next, upNext: keepOrder(prev.upNext, next.upNext) };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [user, version]);

  function reload() {
    setVersion((n) => n + 1);
  }

  async function handleNextEpisode({ entry }: UpNextItem) {
    const { id } = entry.title;
    if (marking.current.has(id)) return;
    marking.current.add(id);
    const r = await markNextEpisode(id);
    marking.current.delete(id);

    if (r.kind === "error") console.error(r.message);
    else reload();
    setNotice({ text: nextEpisodeNotice(entry, r) });
  }

  switch (state.kind) {
    case "loading":
      return <HomeSkeleton />;
    case "error":
      return (
        <main role="alert" className="max-w-80 pt-12 pb-16">
          <p className="mb-5">Не удалось загрузить главную.</p>
          <Button
            type="button"
            onClick={() => {
              setState({ kind: "loading" });
              reload();
            }}
          >
            Повторить
          </Button>
        </main>
      );
    case "ready": {
      const { today, upNext, week, libraryEmpty } = state;
      const name = firstName(user.display_name);

      if (libraryEmpty) {
        return (
          <main className="pt-6 pb-16 md:pt-11">
            <Welcome name={name} />
            <ReleasesRail today={today} />
          </main>
        );
      }

      const [first, ...rest] = upNext;
      const summary = week !== null ? weekSummary(week) : null;
      return (
        <>
          <main className="pt-6 pb-16 md:pt-11">
            <header className="mb-5 flex flex-col-reverse gap-1.5 md:mb-6 md:flex-row md:items-end md:justify-between md:gap-6">
              <div className="min-w-0">
                <h1 className="text-text font-serif text-[40px] leading-none break-words md:text-[56px]">
                  {greeting(user.timezone)}, {name}
                </h1>
                {summary !== null && <p className="mt-2.5">{summary}</p>}
              </div>
              <p className="text-faint shrink-0 text-[11px] font-semibold tracking-[.16em] uppercase md:text-xs">
                {longDate(today)}
              </p>
            </header>

            {first !== undefined ? (
              <Hero
                key={first.entry.title.id}
                item={first}
                today={today}
                onNextEpisode={() => void handleNextEpisode(first)}
              />
            ) : (
              <NothingNext />
            )}
            <ContinueRail items={rest} onNextEpisode={(item) => void handleNextEpisode(item)} />
            <WeekCalendar today={today} items={week} version={version} onRetry={reload} />
            <ReleasesRail today={today} />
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

function HomeSkeleton() {
  return (
    <main role="status" className="pt-6 md:pt-11">
      <span className="sr-only">Загрузка главной</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="bg-surface mb-5 h-10 w-72 max-w-full rounded-lg md:mb-6 md:h-14" />
        <div className="bg-surface rounded-card h-110 lg:h-95" />
      </div>
    </main>
  );
}
