import { useState } from "react";
import type { SubmitEvent } from "react";
import { REVIEW_MAX, deleteReview, saveReview } from "../../api/reviews";
import type { Review, ReviewPut, ReviewSaved, Visibility } from "../../api/types";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { visibilityLabels } from "./text";

const ratings = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const visibilities: Visibility[] = ["public", "followers", "private"];

const choiceClass =
  "bg-raised text-text hover:bg-white/12 has-focus-visible:outline-accent has-checked:bg-accent has-checked:text-on-accent aria-pressed:bg-accent aria-pressed:text-on-accent focus-visible:outline-accent grid h-11 cursor-pointer place-items-center rounded-xl text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2";

const textButtonClass =
  "focus-visible:outline-accent h-11 cursor-pointer rounded-sm text-sm font-semibold focus-visible:outline-2";

type Props = {
  title: { id: number; title_ru: string };
  review: Review | null; // null — новая рецензия
  rating: number | null; // текущая оценка в библиотеке
  onSaved: (saved: ReviewSaved) => void;
  onDeleted: () => void;
  onClose: () => void;
};

export function ReviewDialog({ title, review, rating, onSaved, onDeleted, onClose }: Props) {
  const [body, setBody] = useState(review?.body ?? "");
  const [score, setScore] = useState(rating);
  const [hasSpoilers, setHasSpoilers] = useState(review?.has_spoilers ?? false);
  const [visibility, setVisibility] = useState<Visibility>(review?.visibility ?? "public");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const length = Array.from(body.trim()).length;

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (length === 0) {
      setError("Напишите хотя бы пару слов.");
      document.getElementById("review-body")?.focus();
      return;
    }
    if (length > REVIEW_MAX) {
      setError(`Слишком длинно: до ${REVIEW_MAX.toLocaleString("ru")} знаков.`);
      return;
    }

    const payload: ReviewPut = { body, has_spoilers: hasSpoilers, visibility };
    // Оценку шлём, только если её поменяли: иначе сервер не трогает библиотеку
    if (score !== rating) payload.rating = score;

    setBusy(true);
    setError(null);
    const r = await saveReview(title.id, payload);
    setBusy(false);
    if (r.kind === "ok") {
      onSaved(r.data);
      return;
    }
    console.error(r.message);
    setError("Не удалось сохранить. Попробуйте ещё раз.");
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await deleteReview(title.id);
    setBusy(false);
    if (r.kind === "ok") {
      onDeleted();
      return;
    }
    console.error(r.message);
    setError("Не удалось удалить. Попробуйте ещё раз.");
  }

  return (
    <Dialog labelledBy="review-title" size="lg" onClose={onClose}>
      <form
        noValidate
        onSubmit={(e) => void handleSubmit(e)}
        className="flex h-full flex-col sm:max-h-[calc(100dvh-4rem)]"
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-8 sm:pt-7 sm:pb-5">
          <div className="min-w-0">
            <h2
              id="review-title"
              className="text-text font-serif text-[30px] leading-none sm:text-[38px]"
            >
              {review === null ? "Новая рецензия" : "Ваша рецензия"}
            </h2>
            <p className="mt-2 truncate text-sm">{title.title_ru}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="bg-raised hover:text-text focus-visible:outline-accent grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl focus-visible:outline-2"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-4.5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6.5 overflow-y-auto px-5 pt-2 pb-7 sm:px-8">
          <label className="text-muted block text-sm font-medium">
            <span className="flex justify-between gap-3">
              Текст
              <span
                className={`tabular-nums ${length > REVIEW_MAX ? "text-danger" : "text-faint"}`}
              >
                {length.toLocaleString("ru")} / {REVIEW_MAX.toLocaleString("ru")}
              </span>
            </span>
            <textarea
              id="review-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              autoFocus
              placeholder="Что зацепило, что нет. Первый абзац станет заголовком карточки."
              aria-invalid={error !== null && length === 0}
              className="rounded-control bg-raised text-text ring-faint focus:ring-accent aria-invalid:ring-danger placeholder:text-faint mt-2 block min-h-50 w-full resize-y px-4 py-3.5 text-base leading-relaxed ring-1 outline-hidden transition-shadow ring-inset focus:ring-2"
            />
          </label>

          <fieldset>
            <legend className="text-muted mb-2.5 text-sm font-medium">
              Оценка <span className="text-faint font-normal">· сохранится в библиотеку</span>
            </legend>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {ratings.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={n === score}
                  // повторное нажатие снимает оценку
                  onClick={() => setScore(n === score ? null : n)}
                  className={choiceClass}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-muted mb-2.5 text-sm font-medium">Кто видит рецензию</legend>
            <div className="grid grid-cols-3 gap-2">
              {visibilities.map((value) => (
                <label key={value} className={choiceClass}>
                  <input
                    type="radio"
                    name="review-visibility"
                    value={value}
                    checked={visibility === value}
                    onChange={() => setVisibility(value)}
                    className="sr-only"
                  />
                  {visibilityLabels[value]}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="text-text flex cursor-pointer items-center gap-3 text-[15px] font-semibold">
            <input
              type="checkbox"
              checked={hasSpoilers}
              onChange={(e) => setHasSpoilers(e.target.checked)}
              className="accent-accent size-5 cursor-pointer"
            />
            Есть спойлеры — скрыть текст, пока читатель не откроет
          </label>

          {review !== null &&
            (confirming ? (
              <div className="text-sm">
                <p>Удалить рецензию? Оценка в библиотеке останется.</p>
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
                Удалить рецензию
              </button>
            ))}
        </div>

        <div className="border-line flex flex-col gap-3 border-t px-5 pt-4 pb-5 sm:flex-row sm:items-center sm:justify-end sm:px-8 sm:pt-5 sm:pb-7">
          {error !== null && (
            <p role="alert" className="text-danger text-sm sm:mr-auto">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <div className="flex-1 sm:flex-none">
              <Button type="button" variant="ghost" onClick={onClose}>
                Отмена
              </Button>
            </div>
            <div className="flex-1 sm:flex-none">
              <Button type="submit" disabled={busy}>
                {busy ? "Сохраняем…" : "Опубликовать"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
