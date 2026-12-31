import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { addEntry, markNextEpisode } from "../../api/library";
import { getTitle } from "../../api/titles";
import type { LibraryItem, Review, TitleFull } from "../../api/types";
import { Button } from "../../components/Button";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
import { EntryDialog } from "../library/EntryDialog";
import { TitleReviews } from "../review/TitleReviews";
import { Episodes } from "./Episodes";
import { Poster } from "./Poster";
import { nextEpisodeNotice } from "../library/nextEpisode";
import { categoryLabels, episodesLabel, statusDotClasses, statusLabels } from "./labels";

export function TitlePage() {
  const { titleId = "" } = useParams();

  // key: у каждого тайтла своё состояние при переходе с одного на другой
  return <TitleView key={titleId} titleId={titleId} />;
}

type State =
  | { kind: "loading" }
  | { kind: "not_found" }
  | { kind: "error" }
  | { kind: "ready"; title: TitleFull; entry: LibraryItem | null; review: Review | null };

type ViewProps = { titleId: string };

function TitleView({ titleId }: ViewProps) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<NoticeValue | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getTitle(titleId).then((r) => {
      if (cancelled) return;
      if (r.kind === "error") console.error(r.message);
      setState(
        r.kind === "ok" ? { kind: "ready", title: r.title, entry: r.entry, review: r.review } : r,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [titleId, attempt]);

  function setEntry(entry: LibraryItem | null) {
    setState((prev) => (prev.kind === "ready" ? { ...prev, entry } : prev));
  }

  function setReview(review: Review | null) {
    setState((prev) => (prev.kind === "ready" ? { ...prev, review } : prev));
  }

  async function handleAdd(title: TitleFull) {
    if (busy.current) return;
    busy.current = true;
    const r = await addEntry(title.id, "planned");
    busy.current = false;
    if (r.kind === "ok") {
      setEntry(r.item);
      return;
    }
    if (r.kind === "error") console.error(r.message);
    setNotice({ text: "Не удалось добавить. Попробуйте ещё раз." });
  }

  async function handleNextEpisode(entry: LibraryItem) {
    if (busy.current) return;
    busy.current = true;
    const r = await markNextEpisode(entry.title.id);
    busy.current = false;
    if (r.kind === "ok") setEntry(r.item);
    if (r.kind === "error") console.error(r.message);
    setNotice({ text: nextEpisodeNotice(entry, r) });
  }

  switch (state.kind) {
    case "loading":
      return (
        <main role="status" className="pt-6">
          <span className="sr-only">Загрузка</span>
          <div className="rounded-control bg-surface aspect-2/3 w-40 motion-safe:animate-pulse md:w-65" />
        </main>
      );
    case "not_found":
      return (
        <main className="pt-6">
          <h1 className="text-text font-serif text-4xl">Такого тайтла нет</h1>
          <p className="mt-3">
            Найдите его через поиск или{" "}
            <Link to="/library" className="text-accent hover:text-accent-hover font-semibold">
              вернитесь в библиотеку
            </Link>
            .
          </p>
        </main>
      );
    case "error":
      return (
        <main role="alert" className="max-w-80 pt-6">
          <p className="mb-5">Не удалось загрузить страницу.</p>
          <Button
            type="button"
            onClick={() => {
              setState({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
          >
            Повторить
          </Button>
        </main>
      );
    case "ready": {
      const { title, entry, review } = state;
      return (
        <main className="pt-6 pb-16">
          {title.backdrop_path !== null && <Backdrop path={title.backdrop_path} />}

          <div className="relative grid gap-8 md:grid-cols-[260px_1fr] md:gap-12">
            <div className="rounded-control aspect-2/3 w-40 overflow-hidden md:w-full">
              <Poster path={title.poster_path} title={title.title_ru} />
            </div>

            <div className="min-w-0">
              <h1 className="text-text font-serif text-4xl leading-tight break-words md:text-5xl">
                {title.title_ru}
              </h1>
              {title.title_orig !== null && title.title_orig !== title.title_ru && (
                <p className="mt-2 text-lg break-words">{title.title_orig}</p>
              )}
              <p className="mt-4 text-sm">{facts(title)}</p>
              {title.ext_rating !== null && (
                <p className="mt-1 text-sm">
                  Оценка TMDB:{" "}
                  <span className="text-text font-semibold">
                    {title.ext_rating.toLocaleString("ru", { minimumFractionDigits: 1 })}
                  </span>
                </p>
              )}

              <div className="mt-7">
                {entry === null ? (
                  <div className="max-w-70">
                    <Button type="button" onClick={() => void handleAdd(title)}>
                      Добавить в библиотеку
                    </Button>
                  </div>
                ) : (
                  <Entry
                    entry={entry}
                    onEdit={() => setEditing(true)}
                    onNextEpisode={() => void handleNextEpisode(entry)}
                  />
                )}
              </div>

              <p className="mt-8 max-w-160 leading-relaxed">
                {title.overview ?? "Описания пока нет."}
              </p>
            </div>
          </div>

          {title.type === "show" && (
            <Episodes
              titleId={title.id}
              watched={entry?.episodes_watched ?? 0}
              onChange={setEntry}
              notify={(text) => setNotice({ text })}
            />
          )}

          <TitleReviews
            title={title}
            review={review}
            entry={entry}
            onSaved={(saved) => {
              setReview(saved.review);
              setEntry(saved.entry); // оценка могла поменяться, а тайтл — добавиться
              setNotice({ text: "Рецензия опубликована" });
            }}
            onDeleted={() => {
              setReview(null);
              setNotice({ text: "Рецензия удалена" });
            }}
          />

          {editing && entry !== null && (
            <EntryDialog
              item={entry}
              onChange={setEntry}
              onRemoved={() => {
                setEntry(null);
                setEditing(false);
              }}
              onClose={() => setEditing(false)}
            />
          )}
          <Notice notice={notice} onHide={() => setNotice(null)} />
        </main>
      );
    }
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

// «Сериал, 2005, 186 серий, комедия»
function facts(title: TitleFull): string {
  const parts = [categoryLabels[title.category]];
  if (title.year !== null) parts.push(String(title.year));
  if (title.episodes_total !== null && title.episodes_total > 0) {
    parts.push(episodesLabel(title.episodes_total));
  }
  if (title.runtime_min !== null) parts.push(`${title.runtime_min} мин`);
  return [...parts, ...title.genres.map((genre) => genre.toLowerCase())].join(", ");
}

type EntryProps = {
  entry: LibraryItem;
  onEdit: () => void;
  onNextEpisode: () => void;
};

function Entry({ entry, onEdit, onNextEpisode }: EntryProps) {
  const total = entry.title.episodes_total;
  const canMark = entry.title.type === "show" && entry.status !== "completed";

  return (
    <div className="max-w-105">
      <ul aria-label="В вашей библиотеке" className="mb-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        <li className="text-text inline-flex items-center gap-2 font-semibold">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${statusDotClasses[entry.status]}`}
          />
          {statusLabels[entry.status]}
        </li>
        <li>
          {entry.rating === null ? (
            "Вы не оценили"
          ) : (
            <>
              Ваша оценка: <b className="text-accent">{entry.rating}</b>
            </>
          )}
        </li>
        {entry.is_favorite && <li>В избранном</li>}
      </ul>

      <div className="flex flex-wrap gap-3">
        {canMark && (
          <div className="min-w-35 flex-1">
            <Button type="button" onClick={onNextEpisode}>
              +1 серия
            </Button>
          </div>
        )}
        <div className="min-w-35 flex-1">
          <Button type="button" variant="ghost" onClick={onEdit}>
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
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            </svg>
            Изменить
          </Button>
        </div>
      </div>

      {canMark && total !== null && total > 0 && (
        <>
          <div className="bg-raised mt-5 h-1.5 overflow-hidden rounded-full" aria-hidden="true">
            <div
              className="bg-accent h-full rounded-full"
              style={{ width: `${Math.min(100, (entry.episodes_watched / total) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-sm tabular-nums">
            Просмотрено {entry.episodes_watched} из {total}
          </p>
        </>
      )}
    </div>
  );
}

type BackdropProps = { path: string };

// Кадр под шапкой и началом страницы, растворяется в фоне
function Backdrop({ path }: BackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-130 overflow-hidden"
    >
      <img
        src={`https://image.tmdb.org/t/p/w1280${path}`}
        alt=""
        className="size-full object-cover opacity-30"
      />
      <div className="to-bg absolute inset-0 bg-linear-to-b from-transparent" />
    </div>
  );
}
