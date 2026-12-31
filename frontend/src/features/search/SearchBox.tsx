import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import { Link, useNavigate } from "react-router";
import { SEARCH_MAX, SEARCH_MIN, searchTitles } from "../../api/titles";
import type { TitleSearchItem } from "../../api/types";
import { Poster } from "../title/Poster";
import { categoryLabels, statusLabels } from "../title/labels";
import { SEARCH_INPUT_ID } from "./focusSearch";

// q — запрос, на который пришёл ответ: пока он отличается от набранного, идёт поиск
type Result = { kind: "ok"; q: string; items: TitleSearchItem[] } | { kind: "error"; q: string };

const footerLinkClass =
  "text-accent hover:text-accent-hover focus-visible:outline-accent flex items-center px-4 text-sm font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2";

// Поле с выпадающим списком. Фокус всегда в поле, стрелки двигают выделение (active).
export function SearchBox() {
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); // -1 — ничего не выделено
  const [result, setResult] = useState<Result | null>(null);

  const q = text.trim().slice(0, SEARCH_MAX);
  const enough = q.length >= SEARCH_MIN;
  // Пока идёт новый поиск, прежние результаты остаются на экране
  const items = enough && result?.kind === "ok" ? result.items : [];
  const expanded = open && enough;

  useEffect(() => {
    if (!enough) return;
    let cancelled = false;
    // Ждём паузу в наборе, чтобы не слать запрос на каждую букву
    const timer = setTimeout(async () => {
      const r = await searchTitles(q);
      if (cancelled) return;
      if (r.kind === "error") console.error(r.message);
      setActive(-1);
      setResult(r.kind === "ok" ? { kind: "ok", q, items: r.data } : { kind: "error", q });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, enough]);

  useEffect(() => {
    listRef.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // После перехода к тайтлу. blur — чтобы на телефоне убралась клавиатура
  function reset() {
    inputRef.current?.blur();
    setText("");
    setOpen(false);
    setActive(-1);
    setResult(null);
  }

  // Ctrl/Cmd + клик открывает новую вкладку, поиск здесь не трогаем
  function resetOnLeave(e: MouseEvent) {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey) reset();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return; // набор иероглифов: Enter и стрелки нужны ему
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (items.length === 0) return;
        e.preventDefault(); // иначе курсор прыгает по тексту
        setOpen(true);
        const step = e.key === "ArrowDown" ? 1 : -1;
        const start = active === -1 && step === -1 ? 0 : active;
        setActive((start + step + items.length) % items.length);
        return;
      }
      case "Enter": {
        // Без выделения открываем первый результат, но только если он от текущего запроса
        const item = items[active] ?? (result?.q === q ? items[0] : undefined);
        if (!expanded || item === undefined) return;
        void navigate(`/title/${item.title.id}`);
        reset();
        return;
      }
      case "Escape":
        // type="search" по Esc стирает текст; первый Esc только закрывает список
        if (expanded) e.preventDefault();
        setOpen(false);
        setActive(-1);
        return;
    }
  }

  function message(): string | null {
    if (items.length > 0) return null;
    if (result === null || result.q !== q) return "Ищем…";
    if (result.kind === "error") return "Поиск не ответил. Попробуйте ещё раз.";
    return "Ничего не нашлось. Попробуйте оригинальное название.";
  }

  return (
    <div
      // На телефоне список шире поля: отсчитывается от шапки, а не от этого блока
      className="w-full sm:relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="relative">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="text-subtle pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" />
        </svg>
        <input
          ref={inputRef}
          id={SEARCH_INPUT_ID}
          type="search"
          role="combobox"
          aria-label="Поиск фильмов, сериалов и аниме"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder="Фильм или сериал"
          maxLength={SEARCH_MAX}
          value={text}
          onChange={(e) => {
            setText(e.currentTarget.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className="rounded-control bg-surface text-text placeholder:text-subtle focus:ring-accent h-11 w-full pr-4 pl-11 text-base ring-1 ring-white/15 outline-hidden ring-inset focus:ring-2"
        />
      </div>

      {expanded && (
        // preventDefault: клик по списку не забирает фокус из поля, иначе список закроется раньше
        <div
          ref={listRef}
          onMouseDown={(e) => e.preventDefault()}
          className="rounded-control bg-raised absolute inset-x-5 top-full z-10 mt-2 max-h-[min(30rem,60dvh)] overflow-y-auto shadow-2xl ring-1 shadow-black ring-white/15 sm:inset-x-0"
        >
          <div id={listId} role="listbox" aria-label="Результаты поиска">
            {items.map(({ title, entry }, i) => (
              <Link
                key={title.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                to={`/title/${title.id}`}
                onClick={resetOnLeave}
                className="flex items-center gap-3 p-2.5 hover:bg-white/7 aria-selected:bg-white/12"
              >
                <span className="h-15 w-10 shrink-0 overflow-hidden rounded-md">
                  <Poster path={title.poster_path} title={title.title_ru} small />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-text block truncate text-[15px] font-semibold">
                    {title.title_ru}
                  </span>
                  <span className="block truncate text-sm">
                    {categoryLabels[title.category]}
                    {title.year !== null && `, ${title.year}`}
                  </span>
                </span>
                {entry !== null && (
                  <span className="text-accent shrink-0 pr-1 text-xs font-semibold">
                    {statusLabels[entry.status]}
                  </span>
                )}
              </Link>
            ))}
          </div>
          <p role="status" className={message() === null ? "sr-only" : "p-4 text-sm"}>
            {message() ?? `Найдено: ${items.length}`}
          </p>
          <div className="border-line bg-raised sticky bottom-0 flex h-12 items-stretch justify-between border-t">
            {items.length > 0 && (
              <Link
                to={`/catalog?${new URLSearchParams({ q })}`}
                onClick={resetOnLeave}
                className={footerLinkClass}
              >
                Все результаты<span className="hidden sm:inline">&nbsp;и фильтры</span>
              </Link>
            )}
            <Link
              to={`/people?${new URLSearchParams({ q })}`}
              onClick={resetOnLeave}
              className={footerLinkClass}
            >
              Искать людей
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
