import { useLayoutEffect, useRef, useState } from "react";
import { removeEntry, unmarkLastEpisode, updateEntry } from "../../api/library";
import type { EntryResult } from "../../api/library";
import type { LibraryItem, LibraryUpdate } from "../../api/types";
import { statusLabels } from "../title/labels";
import { statuses } from "./tabs";

const ratings = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const choiceClass =
  "bg-raised text-text hover:bg-white/12 focus-visible:outline-accent aria-pressed:bg-accent aria-pressed:text-on-accent h-11 cursor-pointer rounded-xl text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2";

const textButtonClass =
  "focus-visible:outline-accent h-11 cursor-pointer rounded-sm text-sm font-semibold focus-visible:outline-2";

type Props = {
  item: LibraryItem;
  onChange: (item: LibraryItem) => void;
  onRemoved: () => void;
  onClose: () => void;
};

// Каждое изменение сохраняется сразу, отдельной кнопки «Сохранить» нет.
export function EntryDialog({ item, onChange, onRemoved, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const busy = useRef(false); // изменения по одному, чтобы ответы не перепутались
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const { title } = item;

  // showModal, а не атрибут open: так браузер сам держит фокус внутри и закрывает по Esc.
  // Layout-эффект закрывает окно до удаления из DOM, иначе фокус не вернётся на карточку.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function run(action: () => Promise<EntryResult>) {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    const r = await action();
    busy.current = false;

    switch (r.kind) {
      case "ok":
        onChange(r.item);
        return;
      case "no_episode":
        setError("Отмеченных серий нет.");
        return;
      case "error":
        console.error(r.message);
        setError("Не удалось сохранить. Попробуйте ещё раз.");
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  const update = (body: LibraryUpdate) => void run(() => updateEntry(title.id, body));

  async function remove() {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    const r = await removeEntry(title.id);
    busy.current = false;
    if (r.kind === "ok") {
      onRemoved();
      return;
    }
    console.error(r.message);
    setError("Не удалось удалить. Попробуйте ещё раз.");
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="entry-title"
      onCancel={(e) => {
        e.preventDefault(); // закрывает React, убирая компонент
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // клик по фону вокруг окна
      }}
      className="rounded-card bg-surface text-muted m-auto w-[calc(100%-2.5rem)] max-w-105 ring-1 ring-white/10 ring-inset backdrop:bg-black/70"
    >
      <div className="space-y-6 p-6">
        <div className="flex items-start gap-3">
          <h2
            id="entry-title"
            className="text-text min-w-0 flex-1 font-serif text-2xl leading-tight break-words"
          >
            {title.title_ru}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="hover:text-text focus-visible:outline-accent -mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-2"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-5"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Статус</legend>
          <div className="grid grid-cols-2 gap-2">
            {statuses.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={status === item.status}
                onClick={() => update({ status })}
                className={`${choiceClass} last:col-span-2`}
              >
                {statusLabels[status]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Оценка</legend>
          <div className="grid grid-cols-5 gap-2">
            {ratings.map((rating) => (
              <button
                key={rating}
                type="button"
                aria-pressed={rating === item.rating}
                // повторное нажатие снимает оценку
                onClick={() => update({ rating: rating === item.rating ? null : rating })}
                className={choiceClass}
              >
                {rating}
              </button>
            ))}
          </div>
        </fieldset>

        <button
          type="button"
          aria-pressed={item.is_favorite}
          onClick={() => update({ is_favorite: !item.is_favorite })}
          className={`${choiceClass} w-full`}
        >
          ♥ Избранное
        </button>

        {item.episodes_watched > 0 && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span>Отмечено серий: {item.episodes_watched}</span>
            <button
              type="button"
              onClick={() => void run(() => unmarkLastEpisode(title.id))}
              className={`${textButtonClass} text-accent hover:text-accent-hover`}
            >
              Убрать последнюю
            </button>
          </div>
        )}

        {error !== null && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}

        {confirming ? (
          <div className="text-sm">
            <p>Удалить из библиотеки? Оценка и отметки серий пропадут.</p>
            <div className="mt-1 flex gap-6">
              <button
                type="button"
                onClick={() => void remove()}
                className={`${textButtonClass} text-danger`}
              >
                Удалить
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setConfirming(false)}
                className={`${textButtonClass} text-text`}
              >
                Оставить
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={`${textButtonClass} text-danger`}
          >
            Удалить из библиотеки
          </button>
        )}
      </div>
    </dialog>
  );
}
