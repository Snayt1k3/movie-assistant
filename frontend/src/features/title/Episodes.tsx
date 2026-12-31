import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { getSeasonEpisodes, getSeasons } from "../../api/episodes";
import { markUpTo, unmarkFrom } from "../../api/library";
import type { LibraryItem, Season, SeasonEpisode } from "../../api/types";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { Select } from "../../components/Select";
import {
  airDate,
  chunkCount,
  chunkLabel,
  chunkOf,
  currentChunk,
  currentSeason,
  episodeName,
  watchedFrom,
} from "./seasons";
import { episodesLabel } from "./labels";

// Больше кнопок в ряд не помещается, тогда вместо них список
const MAX_CHIPS = 10;

type Props = {
  titleId: number;
  watched: number; // отмечено серий; поменялось — список пора перечитать
  onChange: (item: LibraryItem) => void;
  notify: (text: string) => void;
};

type Opened = { season: number; items: SeasonEpisode[]; chunk: number };

// Сезоны и серии сериала. Просмотр — всегда «до серии»: нажатие отмечает её и все предыдущие
export function Episodes({ titleId, watched, onChange, notify }: Props) {
  const [seasons, setSeasons] = useState<Season[] | null>(null);
  const [season, setSeason] = useState<number | null>(null); // выбранный
  const [opened, setOpened] = useState<Opened | null>(null); // показанный: пока грузится другой
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [unmarking, setUnmarking] = useState<SeasonEpisode | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getSeasons(titleId).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setFailed(true);
        return;
      }
      setSeasons(r.data);
      // только при открытии: после отметки последней серии сезон сам не переключается
      setSeason((prev) => prev ?? currentSeason(r.data));
    });
    return () => {
      cancelled = true;
    };
  }, [titleId, watched, attempt]);

  useEffect(() => {
    if (season === null) return;
    let cancelled = false;
    getSeasonEpisodes(titleId, season).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") {
        console.error(r.message);
        setFailed(true);
        return;
      }
      setOpened((prev) => ({
        season,
        items: r.data,
        chunk: prev?.season === season ? prev.chunk : currentChunk(r.data),
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [titleId, season, watched, attempt]);

  async function change(item: SeasonEpisode) {
    if (busy.current) return;
    busy.current = true;
    const action = item.state === "watched" ? unmarkFrom : markUpTo;
    const r = await action(titleId, item.episode.id);
    busy.current = false;
    switch (r.kind) {
      case "ok":
        onChange(r.item);
        return;
      case "no_episode":
        notify("Эта серия ещё не вышла.");
        return;
      case "error":
        console.error(r.message);
        notify("Не удалось сохранить отметку. Попробуйте ещё раз.");
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  function handlePress(item: SeasonEpisode) {
    if (seasons === null || opened === null) return;
    // одну отметку легко вернуть, а у многих пропали бы даты просмотра
    if (item.state === "watched" && watchedFrom(seasons, opened.items, item.episode) > 1) {
      setUnmarking(item);
      return;
    }
    void change(item);
  }

  if (failed) {
    return (
      <Section>
        <div role="alert" className="max-w-80">
          <p className="mb-5">Не удалось загрузить серии.</p>
          <Button
            type="button"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            Повторить
          </Button>
        </div>
      </Section>
    );
  }
  if (seasons !== null && seasons.length === 0) {
    return (
      <Section>
        <p>Списка серий пока нет.</p>
      </Section>
    );
  }
  if (seasons === null || opened === null) {
    return (
      <Section>
        <div role="status">
          <span className="sr-only">Загрузка серий</span>
          <div className="rounded-card bg-surface h-80 motion-safe:animate-pulse" />
        </div>
      </Section>
    );
  }

  const chunks = chunkCount(opened.items);
  const stale = opened.season !== season;
  return (
    <Section>
      <p className="mb-5 max-w-160 text-sm leading-relaxed">
        Нажмите на серию, до которой досмотрели: отметятся она и все предыдущие.
      </p>

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <SeasonPicker seasons={seasons} current={season} onPick={setSeason} />
        {chunks > 1 && (
          <Select
            label="Серии"
            value={opened.chunk}
            onChange={(v) => setOpened({ ...opened, chunk: Number(v) })}
          >
            {Array.from({ length: chunks }, (_, i) => (
              <option key={i} value={i}>
                {chunkLabel(opened.items, i)}
              </option>
            ))}
          </Select>
        )}
      </div>

      <ul
        aria-busy={stale}
        className={`lg:columns-2 lg:gap-x-10 ${stale ? "opacity-50 transition-opacity delay-150 duration-200" : ""}`}
      >
        {chunkOf(opened.items, opened.chunk).map((item) => (
          <li key={item.episode.id} className="border-line break-inside-avoid border-b">
            <EpisodeRow item={item} onPress={() => handlePress(item)} />
          </li>
        ))}
      </ul>

      {unmarking !== null && (
        <UnmarkDialog
          item={unmarking}
          count={watchedFrom(seasons, opened.items, unmarking.episode)}
          onConfirm={() => {
            setUnmarking(null);
            void change(unmarking);
          }}
          onClose={() => setUnmarking(null)}
        />
      )}
    </Section>
  );
}

function Section({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="episodes-heading" className="relative mt-14 md:mt-18">
      <h2
        id="episodes-heading"
        className="text-text mb-4 font-serif text-4xl leading-none md:text-5xl"
      >
        Серии
      </h2>
      {children}
    </section>
  );
}

type PickerProps = {
  seasons: Season[];
  current: number | null;
  onPick: (season: number) => void;
};

function SeasonPicker({ seasons, current, onPick }: PickerProps) {
  if (seasons.length > MAX_CHIPS) {
    return (
      <Select label="Сезон" value={current} onChange={(v) => onPick(Number(v))}>
        {seasons.map((s) => (
          <option key={s.season} value={s.season}>
            {s.season} ({s.watched} из {s.episodes})
          </option>
        ))}
      </Select>
    );
  }
  return (
    <div role="group" aria-label="Сезоны" className="flex flex-wrap gap-2">
      {seasons.map((s) => (
        <button
          key={s.season}
          type="button"
          aria-pressed={s.season === current}
          onClick={() => onPick(s.season)}
          className="bg-surface hover:text-text focus-visible:outline-accent aria-pressed:bg-accent aria-pressed:text-on-accent flex h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-bold ring-1 ring-white/8 transition-shadow ring-inset hover:ring-white/24 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:ring-0"
        >
          Сезон {s.season}{" "}
          <span className="font-medium tabular-nums opacity-70">
            {s.watched}/{s.episodes}
          </span>
        </button>
      ))}
    </div>
  );
}

type RowProps = { item: SeasonEpisode; onPress: () => void };

function EpisodeRow({ item, onPress }: RowProps) {
  const { episode, state } = item;
  const watched = state === "watched";
  const name = episodeName(episode);
  return (
    <button
      type="button"
      aria-pressed={watched}
      disabled={state === "upcoming"}
      onClick={onPress}
      className="group focus-visible:outline-accent flex w-full cursor-pointer items-center gap-4 rounded-lg py-3 text-left focus-visible:outline-2 disabled:cursor-default"
    >
      <span
        aria-hidden="true"
        className={`grid size-7 shrink-0 place-items-center rounded-full ${
          watched
            ? "bg-accent text-on-accent"
            : "ring-1 ring-white/20 ring-inset group-enabled:group-hover:ring-white/50 group-disabled:ring-white/8"
        }`}
      >
        {watched && (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
          >
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block text-[15px] font-semibold break-words ${state === "upcoming" ? "text-subtle" : "text-text"}`}
        >
          {/* «Серия 5» уже с номером */}
          {name !== `Серия ${episode.number}` && (
            <span className="text-subtle mr-2 tabular-nums">{episode.number}</span>
          )}
          {name}
        </span>
        <span className="text-subtle mt-0.5 block text-[13px]">{dateLabel(item)}</span>
      </span>
    </button>
  );
}

function dateLabel({ episode, state }: SeasonEpisode): string {
  if (episode.air_date === null) return "Дата выхода неизвестна";
  const date = airDate(episode.air_date);
  return state === "upcoming" ? `Выйдет ${date}` : date;
}

type UnmarkProps = {
  item: SeasonEpisode;
  count: number;
  onConfirm: () => void;
  onClose: () => void;
};

function UnmarkDialog({ item, count, onConfirm, onClose }: UnmarkProps) {
  const { season, number } = item.episode;
  return (
    <Dialog labelledBy="unmark-title" size="sm" onClose={onClose}>
      <div className="space-y-5 p-6 sm:p-7">
        <h2 id="unmark-title" className="text-text font-serif text-[32px] leading-none">
          Снять отметки?
        </h2>
        <p className="text-[15px] leading-relaxed">
          Непросмотренными станут серия {number} сезона {season} и все после неё, всего{" "}
          {episodesLabel(count)}.
        </p>
        <div className="flex flex-col gap-3">
          <Button type="button" onClick={onConfirm}>
            Снять отметки
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Оставить
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
