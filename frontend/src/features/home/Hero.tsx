import { Link } from "react-router";
import type { UpNextItem } from "../../api/types";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { Poster } from "../title/Poster";
import { categoryLabels } from "../title/labels";
import { daysAgo } from "../../dates";
import { episodeName, leftLabel, watchedPercent } from "./upNext";

type Props = {
  item: UpNextItem;
  today: string;
  onNextEpisode: () => void;
};

// Крупный блок: следующая серия случайного сериала из «Смотрю»
export function Hero({ item, today, onNextEpisode }: Props) {
  const { entry, episode, backdrop_path } = item;
  const { title } = entry;
  const name = episodeName(episode);

  const meta = [categoryLabels[title.category]];
  if (title.year !== null) meta.push(String(title.year));
  meta.push(`Сезон ${episode.season}`);

  const eyebrow =
    item.is_new && episode.air_date !== null
      ? `Новая серия · вышла ${daysAgo(episode.air_date, today)}`
      : "Смотреть дальше";

  return (
    <section
      aria-labelledby="hero-title"
      className="rounded-card bg-surface relative isolate flex min-h-110 flex-col justify-end overflow-hidden lg:min-h-95"
    >
      <HeroImage backdrop={backdrop_path} poster={title.poster_path} />
      {/* Затемнение под текстом: на телефоне снизу, на десктопе слева */}
      <div
        aria-hidden="true"
        className="from-bg/95 via-bg/80 absolute inset-0 -z-10 bg-linear-to-t via-45% to-transparent lg:bg-linear-to-r lg:via-40% lg:to-transparent lg:to-85%"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(rgba(255,255,255,.05)_.7px,transparent_1px)] bg-size-[3px_3px]"
      />
      {/* Рамка поверх картинки */}
      <span className="rounded-card pointer-events-none absolute inset-0 ring-1 ring-white/6 ring-inset" />

      <div className="flex flex-1 items-stretch gap-10 p-5 sm:p-8 lg:px-12 lg:py-11">
        <div className="flex min-w-0 flex-1 flex-col justify-end gap-5 lg:max-w-150 lg:justify-between">
          <div>
            <p className="text-accent flex items-center gap-2.5 text-[11px] font-semibold tracking-[.16em] uppercase sm:text-xs">
              <span aria-hidden="true" className="bg-accent size-2 shrink-0 rounded-full" />
              {eyebrow}
            </p>
            <h2
              id="hero-title"
              className="text-text mt-3 line-clamp-3 pb-1.5 font-serif text-[44px] leading-[.98] break-words sm:text-6xl lg:line-clamp-2 xl:text-7xl"
            >
              <Link
                to={`/title/${title.id}`}
                className="focus-visible:outline-accent focus-visible:outline-2"
              >
                {title.title_ru}
              </Link>
            </h2>
            <p className="mt-1.5 text-sm sm:text-[15px]">{meta.join(" · ")}</p>
          </div>

          <div className="space-y-4.5">
            <div className="max-w-105">
              <p className="flex justify-between gap-4 text-[13px] sm:text-sm">
                <span className="text-text min-w-0 truncate font-bold">
                  Серия {episode.number}
                  {name !== null && <span className="font-medium"> · {name}</span>}
                </span>
                <span className="text-subtle shrink-0 tabular-nums">{leftLabel(item)}</span>
              </p>
              <div
                className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/12"
                aria-hidden="true"
              >
                <div
                  className="bg-accent h-full rounded-full transition-[width] duration-300"
                  style={{ width: `${watchedPercent(item)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="button" fullWidth={false} onClick={onNextEpisode}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4.5 shrink-0"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Отметить {episode.number} серию
              </Button>
              {/* На телефоне кнопка закрыла бы кадр: там на тайтл ведёт название */}
              <span className="hidden sm:contents">
                <ButtonLink to={`/title/${title.id}`} variant="ghost">
                  Открыть тайтл
                </ButtonLink>
              </span>
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="rounded-control relative mr-2 ml-auto hidden aspect-2/3 w-50 shrink-0 rotate-3 self-center overflow-hidden shadow-[0_30px_60px_rgb(0_0_0/.5)] lg:block"
        >
          <Poster path={title.poster_path} title={title.title_ru} />
        </div>
      </div>
    </section>
  );
}

type ImageProps = { backdrop: string | null; poster: string | null };

// Кадр и на телефоне: на постере написано название, рядом с заголовком оно задваивалось бы
function HeroImage({ backdrop, poster }: ImageProps) {
  const path = backdrop ?? poster;
  if (path === null) return null;
  return (
    <img
      src={`https://image.tmdb.org/t/p/w1280${path}`}
      alt=""
      className="absolute inset-0 -z-20 size-full object-cover object-top"
    />
  );
}
